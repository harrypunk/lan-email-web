import { microsoftOAuthScopes } from "@email-core/providers";
import type { Clock } from "@email-core/server/clock";
import { SystemClock } from "@email-core/server/clock";
import type { HttpClient } from "@email-core/server/http";
import { FetchHttpClient } from "@email-core/server/http";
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

export interface MicrosoftOAuthConfig {
	clientId: string;
	/** Optional for public clients using PKCE; required by confidential app setups. */
	clientSecret?: string;
	/** Use common, organizations, consumers, a tenant ID, or a verified tenant domain. */
	tenant: string;
	redirectUri: string;
	prompt?: "login" | "consent" | "select_account" | "none";
}

export interface MicrosoftOAuthDependencies {
	http?: HttpClient;
	clock?: Clock;
}

/** Microsoft Entra authorization-code + PKCE adapter for Outlook/Microsoft 365. */
export class MicrosoftOAuthProvider implements OAuthProvider {
	readonly id = "microsoft" as const;

	private readonly clientId: string;
	private readonly clientSecret?: string;
	private readonly redirectUri: string;
	private readonly prompt: string;
	private readonly authorizationEndpoint: string;
	private readonly tokenEndpoint: string;
	private readonly http: HttpClient;
	private readonly clock: Clock;

	constructor(
		config: MicrosoftOAuthConfig,
		dependencies: MicrosoftOAuthDependencies = {},
	) {
		if (!config.clientId.trim()) {
			throw new Error("Microsoft OAuth client ID is required.");
		}
		if (!config.tenant.trim()) {
			throw new Error("Microsoft OAuth tenant selection is required.");
		}
		validateMicrosoftRedirectUri(config.redirectUri);

		const tenant = encodeURIComponent(config.tenant);
		this.clientId = config.clientId;
		this.clientSecret = config.clientSecret;
		this.redirectUri = config.redirectUri;
		this.prompt = config.prompt ?? "select_account";
		this.authorizationEndpoint = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`;
		this.tokenEndpoint = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`;
		this.http = dependencies.http ?? new FetchHttpClient();
		this.clock = dependencies.clock ?? new SystemClock();
	}

	createAuthorizationUrl(input: OAuthAuthorizationUrlInput): string {
		const url = new URL(this.authorizationEndpoint);
		url.searchParams.set("client_id", this.clientId);
		url.searchParams.set("response_type", "code");
		url.searchParams.set("response_mode", "query");
		url.searchParams.set("redirect_uri", this.redirectUri);
		url.searchParams.set("scope", microsoftOAuthScopes.join(" "));
		url.searchParams.set("state", input.state);
		url.searchParams.set("code_challenge", input.codeChallenge);
		url.searchParams.set("code_challenge_method", "S256");
		url.searchParams.set("prompt", this.prompt);
		return url.toString();
	}

	async exchangeAuthorizationCode(
		input: OAuthAuthorizationCodeInput,
	): Promise<OAuthTokenSet> {
		const body = new URLSearchParams({
			grant_type: "authorization_code",
			code: input.code,
			code_verifier: input.codeVerifier,
			redirect_uri: this.redirectUri,
		});
		return this.requestToken(
			body,
			"exchange",
			microsoftOAuthScopes,
			input.signal,
		);
	}

	async refreshAccessToken(
		input: OAuthRefreshTokenInput,
	): Promise<OAuthTokenSet> {
		const body = new URLSearchParams({
			grant_type: "refresh_token",
			refresh_token: input.refreshToken,
		});
		const tokens = await this.requestToken(
			body,
			"refresh",
			input.grantedScopes,
			input.signal,
		);

		// Microsoft rotates refresh tokens when supplied; otherwise retain the old one.
		return tokens.refreshToken
			? tokens
			: { ...tokens, refreshToken: input.refreshToken };
	}

	private async requestToken(
		body: URLSearchParams,
		operation: OAuthTokenOperation,
		fallbackScopes: readonly string[],
		signal?: AbortSignal,
	): Promise<OAuthTokenSet> {
		body.set("client_id", this.clientId);
		if (this.clientSecret) {
			body.set("client_secret", this.clientSecret);
		}

		const response = await this.http.send({
			method: "POST",
			url: this.tokenEndpoint,
			headers: {
				accept: "application/json",
				"content-type": "application/x-www-form-urlencoded",
			},
			body,
			signal,
		});
		const payload = asRecord(response.body);

		if (response.status < 200 || response.status >= 300) {
			const providerErrorCode = readString(payload?.error) ?? "unknown_error";
			if (operation === "refresh" && providerErrorCode === "invalid_grant") {
				throw new OAuthReauthorizationRequiredError(this.id, response.status);
			}
			throw new OAuthProviderError(
				this.id,
				operation,
				response.status,
				providerErrorCode,
			);
		}

		return this.parseTokenSet(
			payload,
			response.status,
			operation,
			fallbackScopes,
		);
	}

	private parseTokenSet(
		payload: Record<string, unknown> | null,
		status: number,
		operation: OAuthTokenOperation,
		fallbackScopes: readonly string[],
	): OAuthTokenSet {
		const accessToken = readString(payload?.access_token);
		const expiresIn = readPositiveNumber(payload?.expires_in);
		if (!payload || !accessToken || expiresIn === null) {
			throw new OAuthProviderError(
				this.id,
				operation,
				status,
				"invalid_response",
			);
		}

		const responseScopes = readString(payload.scope);
		return {
			accessToken,
			refreshToken: readString(payload.refresh_token),
			idToken: readString(payload.id_token),
			tokenType: readString(payload.token_type) ?? "Bearer",
			scopes: responseScopes
				? responseScopes.split(/\s+/).filter(Boolean)
				: [...fallbackScopes],
			expiresAt: new Date(this.clock.now().getTime() + expiresIn * 1000),
		};
	}
}

export function validateMicrosoftRedirectUri(value: string): void {
	const url = new URL(value);
	if (url.hostname === "[::1]" || url.hostname === "::1") {
		throw new Error(
			"Microsoft OAuth does not support IPv6 loopback redirect URIs.",
		);
	}
	const isLoopback =
		url.hostname === "localhost" || url.hostname === "127.0.0.1";
	if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopback)) {
		throw new Error(
			"Microsoft OAuth redirect URI must use HTTPS or loopback HTTP.",
		);
	}
	if (url.hash) {
		throw new Error("Microsoft OAuth redirect URI cannot contain a fragment.");
	}
}

function asRecord(value: unknown): Record<string, unknown> | null {
	return typeof value === "object" && value !== null
		? (value as Record<string, unknown>)
		: null;
}

function readString(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

function readPositiveNumber(value: unknown): number | null {
	const parsed =
		typeof value === "number"
			? value
			: typeof value === "string"
				? Number(value)
				: Number.NaN;
	return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
