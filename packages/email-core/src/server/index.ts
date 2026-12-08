export type {
	AccountMailServiceOptions,
	ImapAuthenticationVerifier,
	ImapFolderLister,
	ImapMessageLister,
	ImapMessageReader,
	MailProtocol,
	PlainTextMailSender,
} from "@email-core/server/account-mail-service";
export {
	AccountMailService,
	AccountOperationError,
	AccountOperationErrorCode,
} from "@email-core/server/account-mail-service";
export type { ServerAuthenticationInput } from "@email-core/server/authentication";
export { AuthenticationError } from "@email-core/server/authentication";
export type {
	CredentialInput,
	EncryptedCredential,
} from "@email-core/server/credential-cipher";
export {
	CredentialCipherError,
	CredentialCipherErrorCode,
	decryptCredential,
	encryptCredential,
} from "@email-core/server/credential-cipher";
export type {
	AuthenticatedSession,
	IdentitySessionServiceOptions,
} from "@email-core/server/identity-session-service";
export {
	IdentitySessionError,
	IdentitySessionErrorCode,
	IdentitySessionService,
} from "@email-core/server/identity-session-service";
export type {
	ImapAuthenticationError,
	ImapAuthenticationInput,
	ImapClientFactory,
	ImapVerificationClient,
} from "@email-core/server/imap-auth";
export { verifyImapAuthentication } from "@email-core/server/imap-auth";
export type {
	ImapFolderClient,
	ImapFolderClientFactory,
	ImapFolderInput,
} from "@email-core/server/imap-folders";
export { listImapFolders } from "@email-core/server/imap-folders";
export type {
	ImapMessageClient,
	ImapMessageClientFactory,
	ImapMessagePageInput,
	ImapMessagePageQuery,
} from "@email-core/server/imap-messages";
export {
	listImapMessages,
	MailReadError,
	MailReadErrorCode,
} from "@email-core/server/imap-messages";
export type {
	ImapReadClient,
	ImapReadClientFactory,
	ImapReadInput,
	ImapReadQuery,
} from "@email-core/server/imap-read";
export { readImapMessage } from "@email-core/server/imap-read";
export type {
	LoginTransactionStore,
	PendingLoginTransaction,
} from "@email-core/server/login-transaction-store";
export { InMemoryLoginTransactionStore } from "@email-core/server/login-transaction-store";
export type {
	MailComposition,
	PlainTextMessage,
	SmtpSendTransport,
	SmtpSendTransportFactory,
} from "@email-core/server/mail-send";
export {
	MailSendError,
	MailSendErrorCode,
	sendPlainTextEmail,
} from "@email-core/server/mail-send";
export type {
	IdentityClaims,
	IdentityLogin,
	IdentityProvider,
	LoginTransaction,
	OidcIdentityConfig,
	OidcIdentityDependencies,
} from "@email-core/server/oidc-identity";
export {
	IdentityProviderError,
	IdentityProviderErrorCode,
	OidcIdentityProvider,
} from "@email-core/server/oidc-identity";
export type {
	MailAccountConnectionInput,
	MailAccountConnectionRepository,
	StoredMailAccountConnection,
} from "@email-core/server/persistence/mail-account-connections";
export {
	AccountConnectionError,
	AccountConnectionErrorCode,
	SqliteMailAccountConnectionRepository,
} from "@email-core/server/persistence/mail-account-connections";
export type {
	CreateMailAccountInput,
	MailAccountRepository,
} from "@email-core/server/persistence/mail-accounts";
export {
	MailAccountRepositoryError,
	MailAccountRepositoryErrorCode,
	SqliteMailAccountRepository,
} from "@email-core/server/persistence/mail-accounts";
export { MysqlMailAccountConnectionRepository } from "@email-core/server/persistence/mysql-account-connection-repository";
export { MysqlMailAccountRepository } from "@email-core/server/persistence/mysql-account-repository";
export { MysqlSessionRepository } from "@email-core/server/persistence/mysql-session-repository";
export { MysqlUserRepository } from "@email-core/server/persistence/mysql-user-repository";
export type {
	CreateSessionRecord,
	SessionRepository,
	StoredSession,
} from "@email-core/server/persistence/session-repository";
export {
	SessionRepositoryError,
	SessionRepositoryErrorCode,
	SqliteSessionRepository,
} from "@email-core/server/persistence/session-repository";
export type {
	IdentityUserInput,
	UserRepository,
} from "@email-core/server/persistence/user-repository";
export {
	SqliteUserRepository,
	UserRepositoryError,
	UserRepositoryErrorCode,
} from "@email-core/server/persistence/user-repository";
export type { SessionReader } from "@email-core/server/request-session";
export {
	currentSession,
	readSessionCookie,
} from "@email-core/server/request-session";
export {
	clearSessionCookie,
	createSessionCookie,
	SESSION_COOKIE_NAME,
} from "@email-core/server/session-cookie";
export type {
	IssuedSession,
	SessionServiceOptions,
} from "@email-core/server/session-service";
export {
	SessionService,
	SessionServiceError,
	SessionServiceErrorCode,
} from "@email-core/server/session-service";
export type {
	SmtpAuthenticationError,
	SmtpAuthenticationInput,
	SmtpTransportFactory,
	SmtpVerificationTransport,
} from "@email-core/server/smtp-auth";
export { verifySmtpAuthentication } from "@email-core/server/smtp-auth";
