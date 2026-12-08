import type { ServerAuthenticationInput } from "@email-core/server/authentication";
import { decryptCredential } from "@email-core/server/credential-cipher";
import { verifyImapAuthentication } from "@email-core/server/imap-auth";
import type {
	MailAccountConnectionRepository,
	StoredMailAccountConnection,
} from "@email-core/server/persistence/mail-account-connections";

export type ImapAuthenticationVerifier = (
	input: ServerAuthenticationInput,
) => Promise<void>;

export interface AccountMailServiceOptions {
	connections: MailAccountConnectionRepository;
	credentialKey: string;
	verifyAuthentication?: ImapAuthenticationVerifier;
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

	constructor(private readonly options: AccountMailServiceOptions) {
		this.verifyAuthentication =
			options.verifyAuthentication ?? verifyImapAuthentication;
	}

	verifyImap(accountId: string, userId: string): Promise<void> {
		return hasText(accountId) && hasText(userId)
			? this.loadAuthentication(accountId, userId).then((input) =>
					this.verifyAuthentication(input),
				)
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
