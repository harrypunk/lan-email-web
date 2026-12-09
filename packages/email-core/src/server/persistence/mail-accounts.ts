import { and, asc, eq } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import type { MailAccount } from "../../accounts";
import { hasNonBlankText, isEmailAddress } from "../validation";
import type { MailAccountConnectionInput } from "./mail-account-connections";
import { isValidMailAccountConnectionInput } from "./mail-account-connections";
import { mailAccountConnections, mailAccounts } from "./schema";

export interface CreateMailAccountInput {
	userId: string;
	email: string;
}

export interface CreateMailAccountWithConnectionInput
	extends CreateMailAccountInput {
	id: string;
	connection: Omit<MailAccountConnectionInput, "accountId">;
}

export interface MailAccountRepository {
	create(input: CreateMailAccountInput): Promise<MailAccount>;
	createWithConnection(
		input: CreateMailAccountWithConnectionInput,
	): Promise<MailAccount>;
	listForUser(userId: string): Promise<readonly MailAccount[]>;
	findOwned(accountId: string, userId: string): Promise<MailAccount | null>;
	deleteOwned(accountId: string, userId: string): Promise<void>;
}

export enum MailAccountRepositoryErrorCode {
	InvalidInput = 1,
	DatabaseError = 2,
}

export class MailAccountRepositoryError extends Error {
	constructor(readonly code: MailAccountRepositoryErrorCode) {
		super();
		this.name = "MailAccountRepositoryError";
	}
}

export class SqliteMailAccountRepository implements MailAccountRepository {
	constructor(private readonly database: BunSQLiteDatabase) {}

	create(input: CreateMailAccountInput): Promise<MailAccount> {
		return isValidCreateMailAccountInput(input)
			? this.insert(input)
			: rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.InvalidInput,
				);
	}

	createWithConnection(
		input: CreateMailAccountWithConnectionInput,
	): Promise<MailAccount> {
		return isValidCreateWithConnectionInput(input)
			? this.insertWithConnection(input)
			: rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.InvalidInput,
				);
	}

	listForUser(userId: string): Promise<readonly MailAccount[]> {
		return hasNonBlankText(userId)
			? this.selectForUser(userId)
			: rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.InvalidInput,
				);
	}

	findOwned(accountId: string, userId: string): Promise<MailAccount | null> {
		return hasNonBlankText(accountId) && hasNonBlankText(userId)
			? this.selectOwned(accountId, userId)
			: rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.InvalidInput,
				);
	}

	deleteOwned(accountId: string, userId: string): Promise<void> {
		return hasNonBlankText(accountId) && hasNonBlankText(userId)
			? this.removeOwned(accountId, userId)
			: rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.InvalidInput,
				);
	}

	private insert(input: CreateMailAccountInput): Promise<MailAccount> {
		const account = {
			id: crypto.randomUUID(),
			userId: input.userId,
			email: input.email,
		};
		const now = new Date();

		return Promise.resolve()
			.then(() =>
				this.database.insert(mailAccounts).values({
					...account,
					createdAt: now,
					updatedAt: now,
				}),
			)
			.then(() => account)
			.catch(() =>
				rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.DatabaseError,
				),
			);
	}

	private insertWithConnection(
		input: CreateMailAccountWithConnectionInput,
	): Promise<MailAccount> {
		const { connection, ...account } = input;
		const { credential, ...settings } = connection;
		const now = new Date();
		return Promise.resolve()
			.then(() =>
				this.database.transaction((transaction) => {
					transaction
						.insert(mailAccounts)
						.values({
							...account,
							createdAt: now,
							updatedAt: now,
						})
						.run();
					transaction
						.insert(mailAccountConnections)
						.values({
							...settings,
							accountId: account.id,
							encryptedCredential: JSON.stringify(credential),
							createdAt: now,
							updatedAt: now,
						})
						.run();
				}),
			)
			.then(() => account)
			.catch(() =>
				rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.DatabaseError,
				),
			);
	}

	private selectForUser(userId: string): Promise<readonly MailAccount[]> {
		return Promise.resolve()
			.then(() =>
				this.database
					.select(accountSelection)
					.from(mailAccounts)
					.where(eq(mailAccounts.userId, userId))
					.orderBy(asc(mailAccounts.email)),
			)
			.catch(() =>
				rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.DatabaseError,
				),
			);
	}

	private selectOwned(
		accountId: string,
		userId: string,
	): Promise<MailAccount | null> {
		return Promise.resolve()
			.then(() =>
				this.database
					.select(accountSelection)
					.from(mailAccounts)
					.where(
						and(
							eq(mailAccounts.id, accountId),
							eq(mailAccounts.userId, userId),
						),
					)
					.limit(1),
			)
			.then((accounts) => accounts[0] ?? null)
			.catch(() =>
				rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.DatabaseError,
				),
			);
	}

	private removeOwned(accountId: string, userId: string): Promise<void> {
		return Promise.resolve()
			.then(() =>
				this.database
					.delete(mailAccounts)
					.where(
						and(
							eq(mailAccounts.id, accountId),
							eq(mailAccounts.userId, userId),
						),
					),
			)
			.then(() => undefined)
			.catch(() =>
				rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.DatabaseError,
				),
			);
	}
}

const accountSelection = {
	id: mailAccounts.id,
	userId: mailAccounts.userId,
	email: mailAccounts.email,
};

export function isValidCreateMailAccountInput(
	input: CreateMailAccountInput,
): boolean {
	return hasNonBlankText(input.userId) && isEmailAddress(input.email);
}

export function isValidCreateWithConnectionInput(
	input: CreateMailAccountWithConnectionInput,
): boolean {
	return (
		hasNonBlankText(input.id) &&
		isValidCreateMailAccountInput(input) &&
		isValidMailAccountConnectionInput(input.userId, {
			...input.connection,
			accountId: input.id,
		})
	);
}

export function rejectMailAccountRepository(
	code: MailAccountRepositoryErrorCode,
): Promise<never> {
	return Promise.reject(new MailAccountRepositoryError(code));
}
