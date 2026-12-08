export type { ServerAuthenticationInput } from "@email-core/server/authentication";
export { AuthenticationError } from "@email-core/server/authentication";
export type {
	ImapAuthenticationError,
	ImapAuthenticationInput,
	ImapClientFactory,
	ImapVerificationClient,
} from "@email-core/server/imap-auth";
export { verifyImapAuthentication } from "@email-core/server/imap-auth";
export type {
	CreateMailAccountInput,
	MailAccountRepository,
} from "@email-core/server/persistence/mail-accounts";
export {
	MailAccountRepositoryError,
	MailAccountRepositoryErrorCode,
	SqliteMailAccountRepository,
} from "@email-core/server/persistence/mail-accounts";
export type {
	SmtpAuthenticationError,
	SmtpAuthenticationInput,
	SmtpTransportFactory,
	SmtpVerificationTransport,
} from "@email-core/server/smtp-auth";
export { verifySmtpAuthentication } from "@email-core/server/smtp-auth";
