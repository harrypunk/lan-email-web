import type { EncryptedCredential } from "@email-core/server/credential-cipher";
import { isValidCredentialEnvelope } from "@email-core/server/credential-cipher";
import {
	mailAccountConnections,
	mailAccounts,
} from "@email-core/server/persistence/schema";
import { and, eq, getTableColumns } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";

export interface MailAccountConnectionInput {
	accountId: string;
	imapHost: string;
	imapPort: number;
	imapSecure: boolean;
	smtpHost: string;
	smtpPort: number;
	smtpSecure: boolean;
	username: string;
	credential: EncryptedCredential;
}

export interface StoredMailAccountConnection
	extends MailAccountConnectionInput {
	createdAt: Date;
	updatedAt: Date;
}

export interface MailAccountConnectionRepository {
	createForUser(
		userId: string,
		input: MailAccountConnectionInput,
	): Promise<void>;
	findOwned(
		accountId: string,
		userId: string,
	): Promise<StoredMailAccountConnection | null>;
}

export enum AccountConnectionErrorCode {
	InvalidInput = 1,
	AccountNotOwned = 2,
	DatabaseError = 3,
}

export class AccountConnectionError extends Error {
	constructor(readonly code: AccountConnectionErrorCode) {
		super();
		this.name = "AccountConnectionError";
	}
}

export class SqliteMailAccountConnectionRepository
	implements MailAccountConnectionRepository
{
	constructor(private readonly database: BunSQLiteDatabase) {}

	createForUser(
		userId: string,
		input: MailAccountConnectionInput,
	): Promise<void> {
		return isValidMailAccountConnectionInput(userId, input)
			? this.insertOwned(userId, input).catch(mapAccountConnectionError)
			: rejectAccountConnection(AccountConnectionErrorCode.InvalidInput);
	}

	findOwned(
		accountId: string,
		userId: string,
	): Promise<StoredMailAccountConnection | null> {
		return hasConnectionText(accountId) && hasConnectionText(userId)
			? this.selectOwned(accountId, userId)
			: rejectAccountConnection(AccountConnectionErrorCode.InvalidInput);
	}

	private async insertOwned(
		userId: string,
		input: MailAccountConnectionInput,
	): Promise<void> {
		const now = new Date();
		const { credential, ...settings } = input;
		return this.database.transaction(async (transaction) => {
			const owner = await transaction
				.select({ id: mailAccounts.id })
				.from(mailAccounts)
				.where(
					and(
						eq(mailAccounts.id, input.accountId),
						eq(mailAccounts.userId, userId),
					),
				)
				.limit(1);
			return owner.length === 1
				? transaction.insert(mailAccountConnections).values({
						...settings,
						encryptedCredential: JSON.stringify(credential),
						createdAt: now,
						updatedAt: now,
					})
				: rejectAccountConnection(AccountConnectionErrorCode.AccountNotOwned);
		});
	}

	private selectOwned(
		accountId: string,
		userId: string,
	): Promise<StoredMailAccountConnection | null> {
		return Promise.resolve()
			.then(() =>
				this.database
					.select(connectionSelection)
					.from(mailAccountConnections)
					.innerJoin(
						mailAccounts,
						eq(mailAccountConnections.accountId, mailAccounts.id),
					)
					.where(
						and(
							eq(mailAccountConnections.accountId, accountId),
							eq(mailAccounts.userId, userId),
						),
					)
					.limit(1),
			)
			.then((rows) =>
				rows[0] === undefined ? null : toStoredAccountConnection(rows[0]),
			)
			.catch(() =>
				rejectAccountConnection(AccountConnectionErrorCode.DatabaseError),
			);
	}
}

const connectionSelection = getTableColumns(mailAccountConnections);

export function toStoredAccountConnection(
	row: typeof mailAccountConnections.$inferSelect,
): StoredMailAccountConnection {
	const { encryptedCredential, ...connection } = row;
	return {
		...connection,
		credential: JSON.parse(encryptedCredential) as EncryptedCredential,
	};
}

type ConnectionChecker = (
	userId: string,
	input: MailAccountConnectionInput,
) => boolean;

const checkUser: ConnectionChecker = (userId) => hasConnectionText(userId);
const checkAccount: ConnectionChecker = (_userId, input) =>
	hasConnectionText(input.accountId);
const checkHosts: ConnectionChecker = (_userId, input) =>
	hasConnectionText(input.imapHost) && hasConnectionText(input.smtpHost);
const checkPorts: ConnectionChecker = (_userId, input) =>
	isValidPort(input.imapPort) && isValidPort(input.smtpPort);
const checkUsername: ConnectionChecker = (_userId, input) =>
	hasConnectionText(input.username);
const checkCredential: ConnectionChecker = (_userId, input) =>
	isValidCredentialEnvelope(input.credential);
const connectionCheckers: readonly ConnectionChecker[] = [
	checkUser,
	checkAccount,
	checkHosts,
	checkPorts,
	checkUsername,
	checkCredential,
];

export function isValidMailAccountConnectionInput(
	userId: string,
	input: MailAccountConnectionInput,
): boolean {
	return connectionCheckers.every((check) => check(userId, input));
}

export function hasConnectionText(value: string): boolean {
	return value.trim().length > 0;
}

function isValidPort(port: number): boolean {
	return Number.isInteger(port) && port >= 1 && port <= 65_535;
}

export function mapAccountConnectionError(error: unknown): Promise<never> {
	return Promise.reject(
		error instanceof AccountConnectionError
			? error
			: new AccountConnectionError(AccountConnectionErrorCode.DatabaseError),
	);
}

export function rejectAccountConnection(
	code: AccountConnectionErrorCode,
): Promise<never> {
	return Promise.reject(new AccountConnectionError(code));
}
