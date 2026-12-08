import type { EncryptedCredential } from "@email-core/server/credential-cipher";
import { isValidCredentialEnvelope } from "@email-core/server/credential-cipher";
import {
	mailAccountConnections,
	mailAccounts,
} from "@email-core/server/persistence/schema";
import { and, eq } from "drizzle-orm";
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
		return isValidInput(userId, input)
			? this.insertOwned(userId, input).catch(mapError)
			: rejectConnection(AccountConnectionErrorCode.InvalidInput);
	}

	findOwned(
		accountId: string,
		userId: string,
	): Promise<StoredMailAccountConnection | null> {
		return hasText(accountId) && hasText(userId)
			? this.selectOwned(accountId, userId)
			: rejectConnection(AccountConnectionErrorCode.InvalidInput);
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
				: rejectConnection(AccountConnectionErrorCode.AccountNotOwned);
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
				rows[0] === undefined ? null : toStoredConnection(rows[0]),
			)
			.catch(() => rejectConnection(AccountConnectionErrorCode.DatabaseError));
	}
}

const connectionSelection = {
	accountId: mailAccountConnections.accountId,
	imapHost: mailAccountConnections.imapHost,
	imapPort: mailAccountConnections.imapPort,
	imapSecure: mailAccountConnections.imapSecure,
	smtpHost: mailAccountConnections.smtpHost,
	smtpPort: mailAccountConnections.smtpPort,
	smtpSecure: mailAccountConnections.smtpSecure,
	username: mailAccountConnections.username,
	encryptedCredential: mailAccountConnections.encryptedCredential,
	createdAt: mailAccountConnections.createdAt,
	updatedAt: mailAccountConnections.updatedAt,
};

function toStoredConnection(
	row: typeof mailAccountConnections.$inferSelect,
): StoredMailAccountConnection {
	return {
		accountId: row.accountId,
		imapHost: row.imapHost,
		imapPort: row.imapPort,
		imapSecure: row.imapSecure,
		smtpHost: row.smtpHost,
		smtpPort: row.smtpPort,
		smtpSecure: row.smtpSecure,
		username: row.username,
		credential: JSON.parse(row.encryptedCredential) as EncryptedCredential,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	};
}

type ConnectionChecker = (
	userId: string,
	input: MailAccountConnectionInput,
) => boolean;

const checkUser: ConnectionChecker = (userId) => hasText(userId);
const checkAccount: ConnectionChecker = (_userId, input) =>
	hasText(input.accountId);
const checkHosts: ConnectionChecker = (_userId, input) =>
	hasText(input.imapHost) && hasText(input.smtpHost);
const checkPorts: ConnectionChecker = (_userId, input) =>
	isValidPort(input.imapPort) && isValidPort(input.smtpPort);
const checkUsername: ConnectionChecker = (_userId, input) =>
	hasText(input.username);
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

function isValidInput(
	userId: string,
	input: MailAccountConnectionInput,
): boolean {
	return connectionCheckers.every((check) => check(userId, input));
}

function hasText(value: string): boolean {
	return value.trim().length > 0;
}

function isValidPort(port: number): boolean {
	return Number.isInteger(port) && port >= 1 && port <= 65_535;
}

function mapError(error: unknown): Promise<never> {
	return Promise.reject(
		error instanceof AccountConnectionError
			? error
			: new AccountConnectionError(AccountConnectionErrorCode.DatabaseError),
	);
}

function rejectConnection(code: AccountConnectionErrorCode): Promise<never> {
	return Promise.reject(new AccountConnectionError(code));
}
