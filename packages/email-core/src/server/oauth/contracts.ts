import type { MailProviderId } from "@email-core/accounts";

export interface OAuthAuthorizationUrlInput {
	state: string;
	codeChallenge: string;
}

export interface OAuthAuthorizationCodeInput {
	code: string;
	codeVerifier: string;
	state: string;
	signal?: AbortSignal;
}

export interface OAuthRefreshTokenInput {
	refreshToken: string;
	/** Scopes already granted to this refresh token, as persisted by the caller. */
	grantedScopes: readonly string[];
	signal?: AbortSignal;
}

/** Server-side token material. Never return this type from a public UI API. */
export interface OAuthTokenSet {
	accessToken: string;
	refreshToken?: string;
	idToken?: string;
	tokenType: string;
	scopes: readonly string[];
	expiresAt: Date;
}

/**
 * Provider-specific protocol adapter. Storage, local users, and UI redirects are
 * deliberately outside this boundary.
 */
export interface OAuthProvider {
	readonly id: MailProviderId;
	createAuthorizationUrl(input: OAuthAuthorizationUrlInput): string;
	exchangeAuthorizationCode(
		input: OAuthAuthorizationCodeInput,
	): Promise<OAuthTokenSet>;
	refreshAccessToken(input: OAuthRefreshTokenInput): Promise<OAuthTokenSet>;
}
