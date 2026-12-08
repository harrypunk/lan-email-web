export type {
	AuthenticationError,
	ServerAuthenticationInput,
} from "@email-core/server/authentication";
export type {
	ImapAuthenticationError,
	ImapAuthenticationInput,
	ImapAuthenticationResult,
	ImapClientFactory,
	ImapVerificationClient,
} from "@email-core/server/imap-auth";
export { verifyImapAuthentication } from "@email-core/server/imap-auth";
export type {
	SmtpAuthenticationError,
	SmtpAuthenticationInput,
	SmtpAuthenticationResult,
	SmtpTransportFactory,
	SmtpVerificationTransport,
} from "@email-core/server/smtp-auth";
export { verifySmtpAuthentication } from "@email-core/server/smtp-auth";
