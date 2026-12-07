import { describe, expect, test } from "bun:test";
import {
	AuthorizationCodeFlow,
	InMemoryOAuthTransactionStore,
	OAuthReauthorizationRequiredError,
} from "@email-core/server";
import { MicrosoftOpenIdClientProvider } from "@email-core/server/oauth/microsoft-openid-client";

interface RecordedRequest {
	url: string;
	body: URLSearchParams | null;
	signal?: AbortSignal;
}

class StubFetch {
	readonly requests: RecordedRequest[] = [];
	private readonly responses: Array<{ status: number; body: unknown }> = [];

	respond(status: number, body: unknown): void {
		this.responses.push({ status, body });
	}

	implementation(): typeof fetch {
		return Object.assign(
			async (...args: Parameters<typeof fetch>) => {
				const [input, init] = args;
				const response = this.responses.shift();
				if (!response) {
					throw new Error("No stub fetch response configured.");
				}
				this.requests.push({
					url: String(input),
					body:
						init?.body instanceof URLSearchParams ? init.body : null,
					signal: init?.signal ?? undefined,
				});
				return new Response(JSON.stringify(response.body), {
					status: response.status,
					headers: { "content-type": "application/json" },
				});
			},
			{ preconnect() {} },
		);
	}
}

const config = {
	clientId: "test-client-id",
	clientSecret: "test-client-secret",
	tenant: "common",
	redirectUri: "https://mail.blackpink.io/oauth/microsoft/callback",
} as const;

function discoveryMetadata() {
	return {
		issuer: "https://login.microsoftonline.com/common/v2.0",
		authorization_endpoint:
			"https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
		token_endpoint:
			"https://login.microsoftonline.com/common/oauth2/v2.0/token",
		jwks_uri: "https://login.microsoftonline.com/common/discovery/v2.0/keys",
	};
}

async function getRejection(promise: Promise<unknown>): Promise<unknown> {
	try {
		await promise;
	} catch (error) {
		return error;
	}
	throw new Error("Expected the promise to reject.");
}

describe("MicrosoftOpenIdClientProvider", () => {
	test("supports the existing flow and refresh contract", async () => {
		const fetchStub = new StubFetch();
		fetchStub.respond(200, discoveryMetadata());
		fetchStub.respond(200, {
			access_token: "access-token",
			refresh_token: "refresh-token",
			token_type: "Bearer",
			expires_in: 3600,
		});
		fetchStub.respond(200, {
			access_token: "refreshed-access-token",
			token_type: "Bearer",
			expires_in: 3600,
		});
		const provider = await MicrosoftOpenIdClientProvider.discover(config, {
			fetch: fetchStub.implementation(),
		});
		const flow = new AuthorizationCodeFlow({
			provider,
			transactions: new InMemoryOAuthTransactionStore(),
		});
		const controller = new AbortController();

		const { authorizationUrl } = await flow.start({ userId: "local-user-1" });
		const url = new URL(authorizationUrl);
		expect(url.pathname).toBe("/common/oauth2/v2.0/authorize");
		expect(url.searchParams.get("code_challenge_method")).toBe("S256");
		expect(url.searchParams.get("prompt")).toBe("select_account");
		expect(url.searchParams.get("scope")).toContain(
			"https://outlook.office.com/SMTP.Send",
		);

		const state = url.searchParams.get("state")!;
		const result = await flow.complete({
			expectedUserId: "local-user-1",
			state,
			code: "authorization-code",
			signal: controller.signal,
		});
		expect(result.tokens.accessToken).toBe("access-token");
		expect(result.userId).toBe("local-user-1");

		const exchangeRequest = fetchStub.requests[1]!;
		expect(exchangeRequest.url).toBe(
			"https://login.microsoftonline.com/common/oauth2/v2.0/token",
		);
		expect(exchangeRequest.body?.get("grant_type")).toBe("authorization_code");
		expect(exchangeRequest.body?.get("code")).toBe("authorization-code");
		expect(exchangeRequest.body?.get("code_verifier")).not.toBeNull();
		expect(exchangeRequest.body?.get("client_secret")).toBe(
			config.clientSecret,
		);
		expect(exchangeRequest.body?.get("redirect_uri")).toBe(config.redirectUri);

		const refreshed = await provider.refreshAccessToken({
			refreshToken: result.tokens.refreshToken!,
			grantedScopes: result.tokens.scopes,
			signal: controller.signal,
		});
		expect(refreshed.accessToken).toBe("refreshed-access-token");
		expect(refreshed.refreshToken).toBe("refresh-token");
		expect(refreshed.scopes).toEqual(result.tokens.scopes);

		const refreshRequest = fetchStub.requests[2]!;
		expect(refreshRequest.body?.get("grant_type")).toBe("refresh_token");
		expect(refreshRequest.body?.get("refresh_token")).toBe("refresh-token");
		expect(refreshRequest.body?.get("scope")).toBe(
			result.tokens.scopes.join(" "),
		);

		controller.abort();
		expect(exchangeRequest.signal?.aborted).toBe(true);
		expect(refreshRequest.signal?.aborted).toBe(true);
	});

	test("maps invalid_grant during refresh to reauthorization required", async () => {
		const fetchStub = new StubFetch();
		fetchStub.respond(200, discoveryMetadata());
		fetchStub.respond(400, { error: "invalid_grant" });
		const provider = await MicrosoftOpenIdClientProvider.discover(config, {
			fetch: fetchStub.implementation(),
		});

		const error = await getRejection(
			provider.refreshAccessToken({
				refreshToken: "revoked-token",
				grantedScopes: ["openid", "offline_access"],
			}),
		);
		expect(error).toBeInstanceOf(OAuthReauthorizationRequiredError);
	});
});
