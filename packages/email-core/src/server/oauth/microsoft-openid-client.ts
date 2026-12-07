import { microsoftOAuthScopes } from "@email-core/providers";
import type { Clock } from "@email-core/server/clock";
import { SystemClock } from "@email-core/server/clock";
import type {
	OAuthAuthorizationCodeInput,
	OAuthAuthorizationUrlInput,
	OAuthProvider,
	OAuthRefreshTokenInput,
	OAuthTokenSet,
} from "@email-core/server/oauth/contracts";
import type { OAuthTokenOperation } from "@email-core/server/oauth/errors";
import {
	OAuthProviderError,
	OAuthReauthorizationRequiredError,
} from "@email-core/server/oauth/errors";
import type { MicrosoftOAuthConfig } from "@email-core/server/oauth/microsoft";
import { validateMicrosoftRedirectUri } from "@email-core/server/oauth/microsoft";
import type { TokenEndpointResponse } from "openid-client";
import {
	authorizationCodeGrant,
	buildAuthorizationUrl,
	Configuration,
	customFetch,
	discovery,
	ResponseBodyError,
	refreshTokenGrant,
} from "openid-client";

const DEFAULT_TIMEOUT_MS = 15_000;

export interface MicrosoftOpenIdClientDependencies {
	fetch?: typeof fetch;
	clock?: Clock;
	timeoutMs?: number;
}

/** Experimental openid-client proof. Not exported from the public server entry. */
export class MicrosoftOpenIdClientProvider implements OAuthProvider {
	readonly id = "microsoft" as const;

	private constructor(
		private readonly options: MicrosoftOAuthConfig,
		private readonly configuration: Configuration,
		private readonly fetchImplementation: typeof fetch,
		private readonly clock: Clock,
		private readonly timeoutMs: number,
	) {}

	static async discover(
		options: MicrosoftOAuthConfig,
		dependencies: MicrosoftOpenIdClientDependencies = {},
	): Promise<MicrosoftOpenIdClientProvider> {
		validateMicrosoftRedirectUri(options.redirectUri);
		const timeoutMs = dependencies.timeoutMs ?? DEFAULT_TIMEOUT_MS;
		if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
			throw new Error("OAuth request timeout must be a positive duration.");
		}

		const fetchImplementation = dependencies.fetch ?? globalThis.fetch;
		const configuration = await discovery(
			new URL(
				`https://login.microsoftonline.com/${encodeURIComponent(options.tenant)}/v2.0`,
			),
			options.clientId,
			options.clientSecret,
			undefined,
			{
				timeout: timeoutMs / 1000,
				[customFetch]: (url, request) =>
					fetchImplementation(url, {
						...request,
						body: request.body as BodyInit,
					}),
			},
		);
		return new MicrosoftOpenIdClientProvider(
			options,
			configuration,
			fetchImplementation,
			dependencies.clock ?? new SystemClock(),
			timeoutMs,
		);
	}

	createAuthorizationUrl(input: OAuthAuthorizationUrlInput): string {
		return buildAuthorizationUrl(this.configuration, {
			redirect_uri: this.options.redirectUri,
			scope: microsoftOAuthScopes.join(" "),
			prompt: this.options.prompt ?? "select_account",
			state: input.state,
			code_challenge: input.codeChallenge,
			code_challenge_method: "S256",
		}).href;
	}

	async exchangeAuthorizationCode(
		input: OAuthAuthorizationCodeInput,
	): Promise<OAuthTokenSet> {
		try {
			const callback = new URL(this.options.redirectUri);
			callback.searchParams.set("code", input.code);
			callback.searchParams.set("state", input.state);
			const tokens = await authorizationCodeGrant(
				this.forRequest(input.signal),
				callback,
				{
					pkceCodeVerifier: input.codeVerifier,
					expectedState: input.state,
				},
			);
			return this.mapTokens(tokens, "exchange", microsoftOAuthScopes);
		} catch (error) {
			throw this.mapError(error, "exchange");
		}
	}

	async refreshAccessToken(
		input: OAuthRefreshTokenInput,
	): Promise<OAuthTokenSet> {
		try {
			const tokens = await refreshTokenGrant(
				this.forRequest(input.signal),
				input.refreshToken,
				{ scope: input.grantedScopes.join(" ") },
			);
			const result = this.mapTokens(tokens, "refresh", input.grantedScopes);
			return result.refreshToken
				? result
				: { ...result, refreshToken: input.refreshToken };
		} catch (error) {
			throw this.mapError(error, "refresh");
		}
	}

	private forRequest(callerSignal?: AbortSignal): Configuration {
		const configuration = new Configuration(
			this.configuration.serverMetadata(),
			this.options.clientId,
			this.options.clientSecret,
		);
		configuration.timeout = this.timeoutMs / 1000;
		configuration[customFetch] = (url, request) => {
			if (
				request.body instanceof URLSearchParams &&
				request.body.get("grant_type") === "authorization_code"
			) {
				request.body.set("redirect_uri", this.options.redirectUri);
			}
			return this.fetchImplementation(url, {
				...request,
				body: request.body as BodyInit,
				signal: combineSignals(request.signal, callerSignal),
			});
		};
		return configuration;
	}

	private mapTokens(
		tokens: TokenEndpointResponse,
		operation: OAuthTokenOperation,
		fallbackScopes: readonly string[],
	): OAuthTokenSet {
		if (
			tokens.expires_in === undefined ||
			!Number.isFinite(tokens.expires_in) ||
			tokens.expires_in <= 0
		) {
			throw new OAuthProviderError(this.id, operation, 200, "invalid_response");
		}
		return {
			accessToken: tokens.access_token,
			refreshToken: tokens.refresh_token,
			idToken: tokens.id_token,
			tokenType: tokens.token_type,
			scopes: tokens.scope
				? tokens.scope.split(/\s+/).filter(Boolean)
				: [...fallbackScopes],
			expiresAt: new Date(
				this.clock.now().getTime() + tokens.expires_in * 1000,
			),
		};
	}

	private mapError(error: unknown, operation: OAuthTokenOperation): unknown {
		if (error instanceof ResponseBodyError) {
			if (operation === "refresh" && error.error === "invalid_grant") {
				return new OAuthReauthorizationRequiredError(this.id, error.status);
			}
			return new OAuthProviderError(
				this.id,
				operation,
				error.status,
				error.error,
			);
		}
		return error;
	}
}

function combineSignals(
	librarySignal?: AbortSignal,
	callerSignal?: AbortSignal,
): AbortSignal | undefined {
	if (librarySignal && callerSignal) {
		return AbortSignal.any([librarySignal, callerSignal]);
	}
	return librarySignal ?? callerSignal;
}
