import { describe, expect, test } from "bun:test";
import {
	AuthorizationCodeFlow,
	FetchHttpClient,
	InMemoryOAuthTransactionStore,
	MicrosoftOAuthProvider,
	OAuthAuthorizationError,
	OAuthProviderError,
	OAuthReauthorizationRequiredError,
	OAuthTransactionError,
	WebCryptoOAuthSecurity,
} from "@email-core/server";
import type {
	Clock,
	ConsumeOAuthTransactionInput,
	HttpClient,
	HttpRequest,
	HttpResponse,
	OAuthTransaction,
	OAuthTransactionStore,
} from "@email-core/server";

class TestClock implements Clock {
	constructor(private current: Date) {}

	now(): Date {
		return new Date(this.current);
	}

	advance(milliseconds: number): void {
		this.current = new Date(this.current.getTime() + milliseconds);
	}
}

class StubHttpClient implements HttpClient {
	readonly requests: HttpRequest[] = [];
	private readonly responses: HttpResponse[] = [];

	respond(status: number, body: unknown): void {
		this.responses.push({ status, body });
	}

	async send(request: HttpRequest): Promise<HttpResponse> {
		this.requests.push(request);
		const response = this.responses.shift();
		if (!response) {
			throw new Error("No stub HTTP response configured.");
		}
		return response;
	}
}

class RecordingTransactionStore implements OAuthTransactionStore {
	readonly saved: OAuthTransaction[] = [];
	private readonly inner = new InMemoryOAuthTransactionStore();

	async save(transaction: OAuthTransaction): Promise<void> {
		this.saved.push(transaction);
		await this.inner.save(transaction);
	}

	consume(
		input: ConsumeOAuthTransactionInput,
	): Promise<OAuthTransaction | null> {
		return this.inner.consume(input);
	}
}

const initialTime = new Date("2026-12-07T12:00:00.000Z");
const config = {
	clientId: "test-client-id",
	clientSecret: "test-client-secret",
	tenant: "common",
	redirectUri: "https://mail.blackpink.io/oauth/microsoft/callback",
} as const;
const existingGrants = [
	"openid",
	"offline_access",
	"https://outlook.office.com/IMAP.AccessAsUser.All",
] as const;

function createHarness() {
	const clock = new TestClock(initialTime);
	const http = new StubHttpClient();
	const security = new WebCryptoOAuthSecurity();
	const transactions = new RecordingTransactionStore();
	const provider = new MicrosoftOAuthProvider(config, { clock, http });
	const flow = new AuthorizationCodeFlow({
		provider,
		transactions,
		security,
		clock,
	});
	return { clock, flow, http, provider, security, transactions };
}

async function getRejection(promise: Promise<unknown>): Promise<unknown> {
	try {
		await promise;
	} catch (error) {
		return error;
	}
	throw new Error("Expected the promise to reject.");
}

function stubFetch(
	implementation: (...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>,
): typeof fetch {
	return Object.assign(implementation, { preconnect() {} });
}

describe("MicrosoftOAuthProvider", () => {
	test.each(["http://[::1]/callback", "https://[::1]/callback"])(
		"rejects unsupported IPv6 loopback redirect URI %s",
		(redirectUri) => {
			expect(
				() => new MicrosoftOAuthProvider({ ...config, redirectUri }),
			).toThrow("IPv6 loopback");
		},
	);

	test("creates a Microsoft authorization URL with OIDC, mail scopes, and PKCE", async () => {
		const { flow, security, transactions } = createHarness();

		const result = await flow.start({ userId: "local-user-1" });
		const url = new URL(result.authorizationUrl);
		const state = url.searchParams.get("state")!;
		const transaction = transactions.saved[0]!;

		expect(url.origin).toBe("https://login.microsoftonline.com");
		expect(url.pathname).toBe("/common/oauth2/v2.0/authorize");
		expect(url.searchParams.get("client_id")).toBe(config.clientId);
		expect(url.searchParams.get("response_type")).toBe("code");
		expect(url.searchParams.get("response_mode")).toBe("query");
		expect(url.searchParams.get("redirect_uri")).toBe(config.redirectUri);
		expect(url.searchParams.get("prompt")).toBe("select_account");
		expect(url.searchParams.get("code_challenge_method")).toBe("S256");
		expect(url.searchParams.get("code_challenge")).toBe(
			await security.createCodeChallenge(transaction.codeVerifier),
		);
		expect(url.searchParams.get("scope")?.split(" ")).toEqual([
			"openid",
			"profile",
			"email",
			"offline_access",
			"https://outlook.office.com/IMAP.AccessAsUser.All",
			"https://outlook.office.com/SMTP.Send",
		]);
		expect(transaction.userId).toBe("local-user-1");
		expect(transaction.stateHash).not.toBe(state);
		expect(transaction.stateHash).toBe(await security.hashState(state));
		expect(result.expiresAt.toISOString()).toBe("2026-12-07T12:10:00.000Z");
	});

	test("exchanges a code with its single-use PKCE verifier", async () => {
		const { flow, http, transactions } = createHarness();
		const { authorizationUrl } = await flow.start({ userId: "local-user-1" });
		const state = new URL(authorizationUrl).searchParams.get("state")!;
		http.respond(200, {
			access_token: "access-token",
			refresh_token: "refresh-token",
			id_token: "id-token",
			token_type: "Bearer",
			expires_in: 3600,
			scope: "openid offline_access",
		});
		const controller = new AbortController();

		const result = await flow.complete({
			expectedUserId: "local-user-1",
			state,
			code: "authorization-code",
			signal: controller.signal,
		});
		const request = http.requests[0]!;

		expect(result.userId).toBe("local-user-1");
		expect(result.provider).toBe("microsoft");
		expect(result.tokens).toEqual({
			accessToken: "access-token",
			refreshToken: "refresh-token",
			idToken: "id-token",
			tokenType: "Bearer",
			scopes: ["openid", "offline_access"],
			expiresAt: new Date("2026-12-07T13:00:00.000Z"),
		});
		expect(request.url).toBe(
			"https://login.microsoftonline.com/common/oauth2/v2.0/token",
		);
		expect(request.signal).toBe(controller.signal);
		expect(request.body.get("grant_type")).toBe("authorization_code");
		expect(request.body.get("code")).toBe("authorization-code");
		expect(request.body.get("code_verifier")).toBe(
			transactions.saved[0]!.codeVerifier,
		);
		expect(request.body.get("client_id")).toBe(config.clientId);
		expect(request.body.get("client_secret")).toBe(config.clientSecret);
		expect(request.body.get("redirect_uri")).toBe(config.redirectUri);

		const replayError = await getRejection(
			flow.complete({
				expectedUserId: "local-user-1",
				state,
				code: "replayed-authorization-code",
			}),
		);
		expect(replayError).toBeInstanceOf(OAuthTransactionError);
		expect(http.requests).toHaveLength(1);
	});

	test("rejects an expired transaction before calling Microsoft", async () => {
		const { clock, flow, http } = createHarness();
		const { authorizationUrl } = await flow.start({ userId: "local-user-1" });
		const state = new URL(authorizationUrl).searchParams.get("state")!;
		clock.advance(10 * 60 * 1000);

		const expiredError = await getRejection(
			flow.complete({
				expectedUserId: "local-user-1",
				state,
				code: "authorization-code",
			}),
		);
		expect(expiredError).toBeInstanceOf(OAuthTransactionError);
		expect(http.requests).toHaveLength(0);
	});

	test("rejects a different local user and consumes the transaction", async () => {
		const { flow, http } = createHarness();
		const { authorizationUrl } = await flow.start({ userId: "local-user-1" });
		const state = new URL(authorizationUrl).searchParams.get("state")!;

		const mismatchError = await getRejection(
			flow.complete({
				expectedUserId: "local-user-2",
				state,
				code: "authorization-code",
			}),
		);
		expect(mismatchError).toBeInstanceOf(OAuthTransactionError);
		expect(http.requests).toHaveLength(0);

		const retryError = await getRejection(
			flow.complete({
				expectedUserId: "local-user-1",
				state,
				code: "authorization-code",
			}),
		);
		expect(retryError).toBeInstanceOf(OAuthTransactionError);
		expect(http.requests).toHaveLength(0);
	});

	test.each(["access_denied", "interaction_required"])(
		"consumes a valid %s callback without exchanging a code",
		async (providerErrorCode) => {
			const { flow, http } = createHarness();
			const { authorizationUrl } = await flow.start({ userId: "local-user-1" });
			const state = new URL(authorizationUrl).searchParams.get("state")!;

			const authorizationError = await getRejection(
				flow.complete({
					expectedUserId: "local-user-1",
					state,
					error: providerErrorCode,
				}),
			);
			expect(authorizationError).toBeInstanceOf(OAuthAuthorizationError);
			expect(authorizationError).toMatchObject({
				provider: "microsoft",
				providerErrorCode,
			});
			expect(http.requests).toHaveLength(0);

			const replayError = await getRejection(
				flow.complete({
					expectedUserId: "local-user-1",
					state,
					error: providerErrorCode,
				}),
			);
			expect(replayError).toBeInstanceOf(OAuthTransactionError);
		},
	);

	test("retains the old refresh token unless Microsoft rotates it", async () => {
		const { http, provider } = createHarness();
		http.respond(200, {
			access_token: "new-access-token",
			token_type: "Bearer",
			expires_in: "3600",
		});

		const result = await provider.refreshAccessToken({
			refreshToken: "existing-refresh-token",
			grantedScopes: existingGrants,
		});
		const request = http.requests[0]!;

		expect(result.refreshToken).toBe("existing-refresh-token");
		expect(result.accessToken).toBe("new-access-token");
		expect(result.scopes).toEqual(existingGrants);
		expect(result.expiresAt.toISOString()).toBe("2026-12-07T13:00:00.000Z");
		expect(request.body.get("grant_type")).toBe("refresh_token");
		expect(request.body.get("refresh_token")).toBe("existing-refresh-token");
	});

	test("returns the rotated refresh token for immediate persistence", async () => {
		const { http, provider } = createHarness();
		http.respond(200, {
			access_token: "new-access-token",
			refresh_token: "rotated-refresh-token",
			scope: "openid",
			expires_in: 3600,
		});

		const result = await provider.refreshAccessToken({
			refreshToken: "existing-refresh-token",
			grantedScopes: existingGrants,
		});

		expect(result.refreshToken).toBe("rotated-refresh-token");
		expect(result.scopes).toEqual(["openid"]);
	});

	test("maps invalid_grant during refresh to reauthorization required", async () => {
		const { http, provider } = createHarness();
		http.respond(400, {
			error: "invalid_grant",
			error_description: "Consent was revoked.",
		});

		const revokedError = await getRejection(
			provider.refreshAccessToken({
				refreshToken: "revoked-token",
				grantedScopes: existingGrants,
			}),
		);
		expect(revokedError).toBeInstanceOf(OAuthReauthorizationRequiredError);
	});

	test("rejects a successful response without required token fields", async () => {
		const { http, provider } = createHarness();
		http.respond(200, { refresh_token: "missing-access-token" });

		const responseError = await getRejection(
			provider.refreshAccessToken({
				refreshToken: "existing-refresh-token",
				grantedScopes: existingGrants,
			}),
		);
		expect(responseError).toMatchObject({
			name: "OAuthProviderError",
			providerErrorCode: "invalid_response",
		} satisfies Partial<OAuthProviderError>);
	});
});

describe("FetchHttpClient", () => {
	test("propagates caller cancellation to an in-flight request", async () => {
		const controller = new AbortController();
		const client = new FetchHttpClient(
			stubFetch(async (_input, init) => {
				const signal = init?.signal;
				return new Promise<Response>((_resolve, reject) => {
					signal?.addEventListener("abort", () => reject(signal.reason), {
						once: true,
					});
				});
			}),
		);

		const pending = client.send({
			method: "POST",
			url: "https://provider.invalid/token",
			headers: {},
			body: new URLSearchParams(),
			signal: controller.signal,
		});
		controller.abort();

		const error = await getRejection(pending);
		expect(error).toMatchObject({ name: "AbortError" });
	});

	test("aborts an in-flight request at its deadline", async () => {
		let requestSignal: AbortSignal | undefined;
		const client = new FetchHttpClient(
			stubFetch(async (_input, init) => {
				const signal = init?.signal;
				requestSignal = signal ?? undefined;
				return new Promise<Response>((_resolve, reject) => {
					signal?.addEventListener("abort", () => reject(signal.reason), {
						once: true,
					});
				});
			}),
			10,
		);

		const error = await getRejection(
			client.send({
				method: "POST",
				url: "https://provider.invalid/token",
				headers: {},
				body: new URLSearchParams(),
			}),
		);
		expect(error).toMatchObject({ name: "TimeoutError" });
		expect(requestSignal?.aborted).toBe(true);
	});
});

describe("WebCryptoOAuthSecurity", () => {
	test("implements the RFC 7636 S256 reference vector", async () => {
		const security = new WebCryptoOAuthSecurity();
		const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";

		const challenge = await security.createCodeChallenge(verifier);
		expect(challenge).toBe(
			"E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
		);
	});
});
