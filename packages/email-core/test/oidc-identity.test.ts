import { describe, expect, test } from "bun:test";
import type { LoginTransaction } from "@email-core/server";
import {
	IdentityProviderError,
	IdentityProviderErrorCode,
	OidcIdentityProvider,
} from "@email-core/server";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { calculatePKCECodeChallenge } from "openid-client";

const config = {
	issuer: "https://identity.example.test",
	clientId: "lan-mail-test",
	clientSecret: "server-secret",
	redirectUri: "https://mail.blackpink.io/auth/oidc/callback",
} as const;

const metadata = {
	issuer: config.issuer,
	authorization_endpoint: "https://identity.example.test/oauth/authorize",
	token_endpoint: "https://identity.example.test/oauth/token",
	jwks_uri: "https://identity.example.test/.well-known/jwks",
};

function discoveryFetch() {
	return Object.assign(
		async () =>
			new Response(JSON.stringify(metadata), {
				status: 200,
				headers: { "content-type": "application/json" },
			}),
		{ preconnect() {} },
	);
}

function signIdentityToken(
	transaction: LoginTransaction,
	privateKey: CryptoKey,
): Promise<string> {
	return new SignJWT({
		email: "user@example.test",
		name: "Test User",
		nonce: transaction.nonce,
	})
		.setProtectedHeader({ alg: "RS256", kid: "test-key" })
		.setIssuer(config.issuer)
		.setAudience(config.clientId)
		.setSubject("identity-subject-1")
		.setIssuedAt()
		.setExpirationTime("1h")
		.sign(privateKey);
}

describe("OidcIdentityProvider", () => {
	test("creates a login URL and a separate expiring PKCE transaction", async () => {
		const now = new Date("2026-12-08T12:00:00.000Z");
		const provider = await OidcIdentityProvider.discover(config, {
			fetch: discoveryFetch(),
			now: () => now,
		});

		const login = await provider.beginLogin();
		const url = new URL(login.authorizationUrl);
		expect(url.pathname).toBe("/oauth/authorize");
		expect(url.searchParams.get("client_id")).toBe(config.clientId);
		expect(url.searchParams.get("redirect_uri")).toBe(config.redirectUri);
		expect(url.searchParams.get("scope")).toBe("openid profile email");
		expect(url.searchParams.get("code_challenge_method")).toBe("S256");
		expect(url.searchParams.get("client_secret")).toBeNull();
		expect(url.searchParams.get("state")).toBe(login.transaction.state);
		expect(url.searchParams.get("nonce")).toBe(login.transaction.nonce);
		expect(login.transaction.expiresAt.toISOString()).toBe(
			"2026-12-08T12:10:00.000Z",
		);
		expect(url.searchParams.get("code_challenge")).toBe(
			await calculatePKCECodeChallenge(login.transaction.codeVerifier),
		);
	});

	test("validates a signed callback and returns only identity claims", async () => {
		const now = new Date("2026-12-08T12:00:00.000Z");
		const { privateKey, publicKey } = await generateKeyPair("RS256");
		const publicJwk = {
			...(await exportJWK(publicKey)),
			kid: "test-key",
			alg: "RS256",
			use: "sig",
		};
		let idToken = "";
		const fetch = Object.assign(
			async (input: string | URL | Request) => {
				const pathname = new URL(String(input)).pathname;
				switch (pathname) {
					case "/.well-known/openid-configuration":
						return Response.json(metadata);
					case "/.well-known/jwks":
						return Response.json({ keys: [publicJwk] });
					case "/oauth/token":
						return Response.json({
							access_token: "test-access-token",
							token_type: "Bearer",
							expires_in: 3600,
							id_token: idToken,
						});
					default:
						return Response.json({}, { status: 404 });
				}
			},
			{ preconnect() {} },
		);
		const provider = await OidcIdentityProvider.discover(config, {
			fetch,
			now: () => now,
		});
		const login = await provider.beginLogin();
		idToken = await signIdentityToken(login.transaction, privateKey);

		const claims = await provider.completeLogin(
			`${config.redirectUri}?code=test-code&state=${encodeURIComponent(login.transaction.state)}`,
			login.transaction,
		);
		expect(claims).toEqual({
			subject: "identity-subject-1",
			email: "user@example.test",
			name: "Test User",
		});
	});

	test("rejects an expired login before token exchange", async () => {
		let now = new Date("2026-12-08T12:00:00.000Z");
		const provider = await OidcIdentityProvider.discover(config, {
			fetch: discoveryFetch(),
			now: () => now,
		});
		const login = await provider.beginLogin();
		now = new Date("2026-12-08T12:11:00.000Z");

		const error: unknown = await provider
			.completeLogin(config.redirectUri, login.transaction)
			.catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(IdentityProviderError);
		expect(error).toMatchObject({
			code: IdentityProviderErrorCode.LoginExpired,
		});
	});

	test("rejects invalid configuration before discovery", async () => {
		let fetchCalled = false;
		const error: unknown = await OidcIdentityProvider.discover(
			{ ...config, issuer: "not-a-url" },
			{
				fetch: Object.assign(
					() => {
						fetchCalled = true;
						return Promise.reject(new Error("Discovery must not be called"));
					},
					{ preconnect() {} },
				),
			},
		).catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(IdentityProviderError);
		expect(error).toMatchObject({
			code: IdentityProviderErrorCode.InvalidConfiguration,
		});
		expect(fetchCalled).toBe(false);
	});
});
