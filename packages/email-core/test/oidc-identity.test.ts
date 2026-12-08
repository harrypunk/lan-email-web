import { describe, expect, test } from "bun:test";
import {
	IdentityProviderError,
	IdentityProviderErrorCode,
	OidcIdentityProvider,
} from "@email-core/server";
import { calculatePKCECodeChallenge } from "openid-client";

const config = {
	issuer: "https://identity.example.test",
	clientId: "lan-mail-test",
	clientSecret: "server-secret",
	redirectUri: "https://mail.blackpink.io/auth/casdoor/callback",
} as const;

const metadata = {
	issuer: config.issuer,
	authorization_endpoint: "https://identity.example.test/oauth/authorize",
	token_endpoint: "https://identity.example.test/api/login/oauth/access_token",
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
