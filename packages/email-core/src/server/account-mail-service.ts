import type { MailFolder } from "../folders";
import type { MailMessageDetail, MailMessagePage } from "../messages";
import type { ServerAuthenticationInput } from "./authentication";
import { decryptCredential } from "./credential-cipher";
import { verifyImapAuthentication } from "./imap-auth";
import { listImapFolders } from "./imap-folders";
import type {
	ImapMessagePageInput,
	ImapMessagePageQuery,
} from "./imap-messages";
import { listImapMessages } from "./imap-messages";
import type { ImapReadInput, ImapReadQuery } from "./imap-read";
import { readImapMessage } from "./imap-read";
import type { MailComposition, PlainTextMessage } from "./mail-send";
import { sendPlainTextEmail } from "./mail-send";
import type {
	MailAccountConnectionRepository,
	StoredMailAccountConnection,
} from "./persistence/mail-account-connections";
import type { MailAccountRepository } from "./persistence/mail-accounts";
import { hasNonBlankText } from "./validation";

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
		return this.usingAuthentication(
			accountId,
			userId,
			(input) => this.sendOwnedMessage(accountId, userId, input, composition),
			"smtp",
		);
	}

	private sendOwnedMessage(
		accountId: string,
		userId: string,
		input: ServerAuthenticationInput,
		composition: MailComposition,
	): Promise<void> {
		return this.options.accounts.findOwned(accountId, userId).then((account) =>
			account === null
				? rejectOperation(AccountOperationErrorCode.AccountNotOwned)
				: this.mailSender(input, {
						...composition,
						from: account.email,
					}),
		);
	}

	private usingAuthentication<Value>(
		accountId: string,
		userId: string,
		use: (input: ServerAuthenticationInput) => Promise<Value>,
		protocol: MailProtocol = "imap",
	): Promise<Value> {
		return hasNonBlankText(accountId) && hasNonBlankText(userId)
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
		const settings = {
			imap: {
				host: connection.imapHost,
				port: connection.imapPort,
				secure: connection.imapSecure,
			},
			smtp: {
				host: connection.smtpHost,
				port: connection.smtpPort,
				secure: connection.smtpSecure,
			},
		}[protocol];
		return {
			...settings,
			username: connection.username,
			password,
		};
	}
}

function rejectOperation(code: AccountOperationErrorCode): Promise<never> {
	return Promise.reject(new AccountOperationError(code));
}
