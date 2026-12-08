import type { MailFolder } from "@email-core/folders";
import type { MailMessageDetail, MailMessagePage } from "@email-core/messages";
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
	ImapReadInput,
	ImapReadQuery,
} from "@email-core/server/imap-read";
import { readImapMessage } from "@email-core/server/imap-read";
import type {
	MailComposition,
	PlainTextMessage,
} from "@email-core/server/mail-send";
import { sendPlainTextEmail } from "@email-core/server/mail-send";
import type {
	MailAccountConnectionRepository,
	StoredMailAccountConnection,
} from "@email-core/server/persistence/mail-account-connections";
import type { MailAccountRepository } from "@email-core/server/persistence/mail-accounts";

export type MailProtocol = "imap" | "smtp";

export type ImapAuthenticationVerifier = (
	input: ServerAuthenticationInput,
) => Promise<void>;

export type ImapFolderLister = (
	input: ServerAuthenticationInput,
) => Promise<readonly MailFolder[]>;

export type ImapMessageLister = (
	input: ImapMessagePageInput,
) => Promise<MailMessagePage>;

export type ImapMessageReader = (
	input: ImapReadInput,
) => Promise<MailMessageDetail | null>;

export type PlainTextMailSender = (
	input: ServerAuthenticationInput,
	message: PlainTextMessage,
) => Promise<void>;

export interface AccountMailServiceOptions {
	accounts: MailAccountRepository;
	connections: MailAccountConnectionRepository;
	credentialKey: string;
	verifyAuthentication?: ImapAuthenticationVerifier;
	listFolders?: ImapFolderLister;
	listMessages?: ImapMessageLister;
	readMessage?: ImapMessageReader;
	sendMessage?: PlainTextMailSender;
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
	private readonly messageReader: ImapMessageReader;
	private readonly mailSender: PlainTextMailSender;

	constructor(private readonly options: AccountMailServiceOptions) {
		this.verifyAuthentication =
			options.verifyAuthentication ?? verifyImapAuthentication;
		this.folderLister = options.listFolders ?? listImapFolders;
		this.messageLister = options.listMessages ?? listImapMessages;
		this.messageReader = options.readMessage ?? readImapMessage;
		this.mailSender = options.sendMessage ?? sendPlainTextEmail;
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

	readMessage(
		accountId: string,
		userId: string,
		query: ImapReadQuery,
	): Promise<MailMessageDetail | null> {
		return this.usingAuthentication(accountId, userId, (input) =>
			this.messageReader({ ...query, ...input }),
		);
	}

	sendMessage(
		accountId: string,
		userId: string,
		composition: MailComposition,
	): Promise<void> {
		return hasText(accountId) && hasText(userId)
			? this.sendOwnedMessage(accountId, userId, composition)
			: rejectOperation(AccountOperationErrorCode.AccountNotOwned);
	}

	private async sendOwnedMessage(
		accountId: string,
		userId: string,
		composition: MailComposition,
	): Promise<void> {
		const account = await this.options.accounts.findOwned(accountId, userId);
		return account === null
			? rejectOperation(AccountOperationErrorCode.AccountNotOwned)
			: this.usingAuthentication(
					accountId,
					userId,
					(input) =>
						this.mailSender(input, {
							...composition,
							from: account.email,
						}),
					"smtp",
				);
	}

	private usingAuthentication<Value>(
		accountId: string,
		userId: string,
		use: (input: ServerAuthenticationInput) => Promise<Value>,
		protocol: MailProtocol = "imap",
	): Promise<Value> {
		return hasText(accountId) && hasText(userId)
			? this.loadAuthentication(accountId, userId, protocol).then(use)
			: rejectOperation(AccountOperationErrorCode.AccountNotOwned);
	}

	private async loadAuthentication(
		accountId: string,
		userId: string,
		protocol: MailProtocol,
	): Promise<ServerAuthenticationInput> {
		const connection = await this.options.connections.findOwned(
			accountId,
			userId,
		);
		return connection === null
			? rejectOperation(AccountOperationErrorCode.AccountNotOwned)
			: this.toAuthentication(connection, protocol);
	}

	private async toAuthentication(
		connection: StoredMailAccountConnection,
		protocol: MailProtocol,
	): Promise<ServerAuthenticationInput> {
		const password = await decryptCredential(
			connection.credential,
			connection.accountId,
			this.options.credentialKey,
		);
		return {
			host: protocol === "imap" ? connection.imapHost : connection.smtpHost,
			port: protocol === "imap" ? connection.imapPort : connection.smtpPort,
			secure:
				protocol === "imap" ? connection.imapSecure : connection.smtpSecure,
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
