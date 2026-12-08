import type { MailFolder } from "@email-core/folders";
import type { MailMessagePage } from "@email-core/messages";
import type { ServerAuthenticationInput } from "@email-core/server/authentication";
import { decryptCredential } from "@email-core/server/credential-cipher";
import { verifyImapAuthentication } from "@email-core/server/imap-auth";
import { listImapFolders } from "@email-core/server/imap-folders";
import type {
	ImapMessagePageInput,
	ImapMessagePageQuery,
} from "@email-core/server/imap-messages";
import { listImapMessages } from "@email-core/server/imap-messages";
import type {
	MailAccountConnectionRepository,
	StoredMailAccountConnection,
} from "@email-core/server/persistence/mail-account-connections";

export type ImapAuthenticationVerifier = (
	input: ServerAuthenticationInput,
) => Promise<void>;

export type ImapFolderLister = (
	input: ServerAuthenticationInput,
) => Promise<readonly MailFolder[]>;

export type ImapMessageLister = (
	input: ImapMessagePageInput,
) => Promise<MailMessagePage>;

export interface AccountMailServiceOptions {
	connections: MailAccountConnectionRepository;
	credentialKey: string;
	verifyAuthentication?: ImapAuthenticationVerifier;
	listFolders?: ImapFolderLister;
	listMessages?: ImapMessageLister;
}

export enum AccountOperationErrorCode {
	AccountNotOwned = 1,
}

export class AccountOperationError extends Error {
	constructor(readonly code: AccountOperationErrorCode) {
		super();
		this.name = "AccountOperationError";
	}
}

export class AccountMailService {
	private readonly verifyAuthentication: ImapAuthenticationVerifier;
	private readonly folderLister: ImapFolderLister;
	private readonly messageLister: ImapMessageLister;

	constructor(private readonly options: AccountMailServiceOptions) {
		this.verifyAuthentication =
			options.verifyAuthentication ?? verifyImapAuthentication;
		this.folderLister = options.listFolders ?? listImapFolders;
		this.messageLister = options.listMessages ?? listImapMessages;
	}

	verifyImap(accountId: string, userId: string): Promise<void> {
		return this.usingAuthentication(
			accountId,
			userId,
			this.verifyAuthentication,
		);
	}

	listFolders(
		accountId: string,
		userId: string,
	): Promise<readonly MailFolder[]> {
		return this.usingAuthentication(accountId, userId, this.folderLister);
	}

	listMessages(
		accountId: string,
		userId: string,
		query: ImapMessagePageQuery,
	): Promise<MailMessagePage> {
		return this.usingAuthentication(accountId, userId, (input) =>
			this.messageLister({ ...query, ...input }),
		);
	}

	private usingAuthentication<Value>(
		accountId: string,
		userId: string,
		use: (input: ServerAuthenticationInput) => Promise<Value>,
	): Promise<Value> {
		return hasText(accountId) && hasText(userId)
			? this.loadAuthentication(accountId, userId).then(use)
			: rejectOperation(AccountOperationErrorCode.AccountNotOwned);
	}

	private async loadAuthentication(
		accountId: string,
		userId: string,
	): Promise<ServerAuthenticationInput> {
		const connection = await this.options.connections.findOwned(
			accountId,
			userId,
		);
		return connection === null
			? rejectOperation(AccountOperationErrorCode.AccountNotOwned)
			: this.toAuthentication(connection);
	}

	private async toAuthentication(
		connection: StoredMailAccountConnection,
	): Promise<ServerAuthenticationInput> {
		const password = await decryptCredential(
			connection.credential,
			connection.accountId,
			this.options.credentialKey,
		);
		return {
			host: connection.imapHost,
			port: connection.imapPort,
			secure: connection.imapSecure,
			username: connection.username,
			password,
		};
	}
}

function hasText(value: string): boolean {
	return value.trim().length > 0;
}

function rejectOperation(code: AccountOperationErrorCode): Promise<never> {
	return Promise.reject(new AccountOperationError(code));
}
