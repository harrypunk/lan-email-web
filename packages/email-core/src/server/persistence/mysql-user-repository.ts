import { mysqlUsers } from "@email-core/server/persistence/schema.mysql";
import type {
	IdentityUserInput,
	UserRepository,
} from "@email-core/server/persistence/user-repository";
import {
	isValidIdentityInput,
	rejectUser,
	UserRepositoryErrorCode,
} from "@email-core/server/persistence/user-repository";
import { hasNonBlankText } from "@email-core/server/validation";
import type { LocalUser } from "@email-core/users";
import { and, eq } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export class MysqlUserRepository implements UserRepository {
	constructor(private readonly database: MySql2Database) {}

	upsertIdentity(input: IdentityUserInput): Promise<LocalUser> {
		return isValidIdentityInput(input)
			? this.upsert(input)
			: rejectUser(UserRepositoryErrorCode.InvalidInput);
	}

	findById(userId: string): Promise<LocalUser | null> {
		return hasNonBlankText(userId)
			? this.database
					.select(userSelection)
					.from(mysqlUsers)
					.where(eq(mysqlUsers.id, userId))
					.limit(1)
					.then((rows) => rows[0] ?? null)
					.catch(() => rejectUser(UserRepositoryErrorCode.DatabaseError))
			: rejectUser(UserRepositoryErrorCode.InvalidInput);
	}

	private upsert(input: IdentityUserInput): Promise<LocalUser> {
		const now = new Date();
		return this.database
			.insert(mysqlUsers)
			.values({
				id: crypto.randomUUID(),
				...input,
				createdAt: now,
				updatedAt: now,
			})
			.onDuplicateKeyUpdate({
				set: {
					email: input.email,
					displayName: input.displayName,
					updatedAt: now,
				},
			})
			.then(() =>
				this.selectIdentity(input.identityIssuer, input.identitySubject),
			)
			.then((user) => user ?? rejectUser(UserRepositoryErrorCode.DatabaseError))
			.catch(() => rejectUser(UserRepositoryErrorCode.DatabaseError));
	}

	private selectIdentity(
		identityIssuer: string,
		identitySubject: string,
	): Promise<LocalUser | null> {
		return this.database
			.select(userSelection)
			.from(mysqlUsers)
			.where(
				and(
					eq(mysqlUsers.identityIssuer, identityIssuer),
					eq(mysqlUsers.identitySubject, identitySubject),
				),
			)
			.limit(1)
			.then((rows) => rows[0] ?? null);
	}
}

const userSelection = {
	id: mysqlUsers.id,
	email: mysqlUsers.email,
	displayName: mysqlUsers.displayName,
};
