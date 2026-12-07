export type MailProviderId = "microsoft" | "gmail";

export type MailAccountStatus =
	| "connected"
	| "reauthorization_required"
	| "disconnected";

/**
 * Public account metadata safe to pass between a server and a UI.
 * Access tokens, refresh tokens, and client secrets do not belong in this type.
 */
export interface MailAccount {
	id: string;
	userId: string;
	provider: MailProviderId;
	providerAccountId: string;
	email: string;
	enabledScopes: readonly string[];
	status: MailAccountStatus;
}
