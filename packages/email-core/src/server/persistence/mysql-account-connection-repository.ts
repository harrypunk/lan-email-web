import type {
	MailAccountConnectionInput,
	MailAccountConnectionRepository,
	StoredMailAccountConnection,
} from "@email-core/server/persistence/mail-account-connections";
import {
	AccountConnectionErrorCode,
	isValidMailAccountConnectionInput,
	mapAccountConnectionError,
	rejectAccountConnection,
	toStoredAccountConnection,
} from "@email-core/server/persistence/mail-account-connections";
import {
	mysqlMailAccountConnections,
	mysqlMailAccounts,
} from "@email-core/server/persistence/schema.mysql";
import { hasNonBlankText } from "@email-core/server/validation";
import { and, eq, getTableColumns } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export class MysqlMailAccountConnectionRepository
	implements MailAccountConnectionRepository
{
	constructor(private readonly database: MySql2Database) {}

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
		return hasNonBlankText(accountId) && hasNonBlankText(userId)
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
				.select({ id: mysqlMailAccounts.id })
				.from(mysqlMailAccounts)
				.where(
					and(
						eq(mysqlMailAccounts.id, input.accountId),
						eq(mysqlMailAccounts.userId, userId),
					),
				)
				.limit(1);
			return owner.length === 1
				? transaction
						.insert(mysqlMailAccountConnections)
						.values({
							...settings,
							encryptedCredential: JSON.stringify(credential),
							createdAt: now,
							updatedAt: now,
						})
						.then(() => undefined)
				: rejectAccountConnection(AccountConnectionErrorCode.AccountNotOwned);
		});
	}

	private async selectOwned(
		accountId: string,
		userId: string,
	): Promise<StoredMailAccountConnection | null> {
		return this.database
			.select(connectionSelection)
			.from(mysqlMailAccountConnections)
			.innerJoin(
				mysqlMailAccounts,
				eq(mysqlMailAccountConnections.accountId, mysqlMailAccounts.id),
			)
			.where(
				and(
					eq(mysqlMailAccountConnections.accountId, accountId),
					eq(mysqlMailAccounts.userId, userId),
				),
			)
			.limit(1)
			.then((rows) =>
				rows[0] === undefined ? null : toStoredAccountConnection(rows[0]),
			)
			.catch(() =>
				rejectAccountConnection(AccountConnectionErrorCode.DatabaseError),
			);
	}
}

const connectionSelection = getTableColumns(mysqlMailAccountConnections);
