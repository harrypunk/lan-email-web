import type { MailProviderId } from "@email-core/accounts";

export interface MailProvider {
	id: MailProviderId;
	name: string;
	authorizationEndpoint: string;
	tokenEndpoint: string;
	scopes: readonly string[];
	setupNote: string;
}

export const microsoftOAuthScopes = [
	"openid",
	"profile",
	"email",
	"offline_access",
	"https://outlook.office.com/IMAP.AccessAsUser.All",
	"https://outlook.office.com/SMTP.Send",
] as const;

/**
 * Provider metadata only. OAuth client IDs and secrets are installation config,
 * never shared constants or browser-exposed values.
 */
export const mailProviders = [
	{
		id: "microsoft",
		name: "Outlook / Microsoft 365",
		authorizationEndpoint:
			"https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
		tokenEndpoint: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
		scopes: microsoftOAuthScopes,
		setupNote:
			"Requires a Microsoft Entra app registration and admin or user consent.",
	},
	{
		id: "gmail",
		name: "Gmail",
		authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
		tokenEndpoint: "https://oauth2.googleapis.com/token",
		scopes: ["https://mail.google.com/"],
		setupNote:
			"Uses a restricted Google scope; verification and test-user limits apply.",
	},
] as const satisfies readonly MailProvider[];

export function getMailProvider(id: MailProviderId): MailProvider | undefined {
	return mailProviders.find((provider) => provider.id === id);
}
