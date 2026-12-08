import type { MailAccount } from "@email-core/accounts";
import { mailAccounts } from "@email-core/server/persistence/schema";
import { hasNonBlankText, isEmailAddress } from "@email-core/server/validation";
import { and, asc, eq } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";

export interface CreateMailAccountInput {
	userId: string;
	email: string;
}

export interface MailAccountRepository {
	create(input: CreateMailAccountInput): Promise<MailAccount>;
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

export function rejectMailAccountRepository(
	code: MailAccountRepositoryErrorCode,
): Promise<never> {
	return Promise.reject(new MailAccountRepositoryError(code));
}
