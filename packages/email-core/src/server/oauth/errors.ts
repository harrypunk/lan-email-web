import type { MailProviderId } from "@email-core/accounts";

export type OAuthTokenOperation = "exchange" | "refresh";

export class OAuthTransactionError extends Error {
	readonly code = "invalid_oauth_transaction";

	constructor() {
		super("The OAuth transaction is invalid, expired, or already used.");
		this.name = "OAuthTransactionError";
	}
}

export class OAuthAuthorizationError extends Error {
	readonly code = "oauth_authorization_failed";

	constructor(
		readonly provider: MailProviderId,
		readonly providerErrorCode: string,
	) {
		super(`${provider} OAuth authorization failed (${providerErrorCode}).`);
		this.name = "OAuthAuthorizationError";
	}
}

export class OAuthProviderError extends Error {
	constructor(
		readonly provider: MailProviderId,
		readonly operation: OAuthTokenOperation,
		readonly status: number,
		readonly providerErrorCode: string,
	) {
		super(
			`${provider} OAuth ${operation} failed with HTTP ${status} (${providerErrorCode}).`,
		);
		this.name = "OAuthProviderError";
	}
}

/** Signals revoked consent or an otherwise unusable refresh token. */
export class OAuthReauthorizationRequiredError extends OAuthProviderError {
	constructor(provider: MailProviderId, status: number) {
		super(provider, "refresh", status, "invalid_grant");
		this.name = "OAuthReauthorizationRequiredError";
	}
}
