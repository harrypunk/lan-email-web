import { and, asc, eq } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import type { MailAccount } from "../../accounts";
import { hasNonBlankText } from "../validation";
import type {
	CreateMailAccountInput,
	CreateMailAccountWithConnectionInput,
	MailAccountRepository,
} from "./mail-accounts";
import {
	isValidCreateMailAccountInput,
	isValidCreateWithConnectionInput,
	MailAccountRepositoryErrorCode,
	rejectMailAccountRepository,
} from "./mail-accounts";
import { mysqlMailAccountConnections, mysqlMailAccounts } from "./schema.mysql";

export class MysqlMailAccountRepository implements MailAccountRepository {
	constructor(private readonly database: MySql2Database) {}

	async create(input: CreateMailAccountInput): Promise<MailAccount> {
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

	async listForUser(userId: string): Promise<readonly MailAccount[]> {
		return hasNonBlankText(userId)
			? this.selectForUser(userId)
			: rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.InvalidInput,
				);
	}

	async findOwned(
		accountId: string,
		userId: string,
	): Promise<MailAccount | null> {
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

	private async insert(input: CreateMailAccountInput): Promise<MailAccount> {
		const account = {
			id: crypto.randomUUID(),
			userId: input.userId,
			email: input.email,
		};
		const now = new Date();
		return this.database
			.insert(mysqlMailAccounts)
			.values({ ...account, createdAt: now, updatedAt: now })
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
		return this.database
			.transaction(async (transaction) => {
				await transaction.insert(mysqlMailAccounts).values({
					...account,
					createdAt: now,
					updatedAt: now,
				});
				await transaction.insert(mysqlMailAccountConnections).values({
					...settings,
					accountId: account.id,
					encryptedCredential: JSON.stringify(credential),
					createdAt: now,
					updatedAt: now,
				});
			})
			.then(() => account)
			.catch(() =>
				rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.DatabaseError,
				),
			);
	}

	private async selectForUser(userId: string): Promise<readonly MailAccount[]> {
		return this.database
			.select(accountSelection)
			.from(mysqlMailAccounts)
			.where(eq(mysqlMailAccounts.userId, userId))
			.orderBy(asc(mysqlMailAccounts.email))
			.catch(() =>
				rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.DatabaseError,
				),
			);
	}

	private async selectOwned(
		accountId: string,
		userId: string,
	): Promise<MailAccount | null> {
		return this.database
			.select(accountSelection)
			.from(mysqlMailAccounts)
			.where(
				and(
					eq(mysqlMailAccounts.id, accountId),
					eq(mysqlMailAccounts.userId, userId),
				),
			)
			.limit(1)
			.then((accounts) => accounts[0] ?? null)
			.catch(() =>
				rejectMailAccountRepository(
					MailAccountRepositoryErrorCode.DatabaseError,
				),
			);
	}

	private removeOwned(accountId: string, userId: string): Promise<void> {
		return this.database
			.delete(mysqlMailAccounts)
			.where(
				and(
					eq(mysqlMailAccounts.id, accountId),
					eq(mysqlMailAccounts.userId, userId),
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
	id: mysqlMailAccounts.id,
	userId: mysqlMailAccounts.userId,
	email: mysqlMailAccounts.email,
};
