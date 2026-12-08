import { users } from "@email-core/server/persistence/schema";
import type { LocalUser } from "@email-core/users";
import { eq } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";

export interface IdentityUserInput {
	identityIssuer: string;
	identitySubject: string;
	email: string | null;
	displayName: string | null;
}

export interface UserRepository {
	upsertIdentity(input: IdentityUserInput): Promise<LocalUser>;
	findById(userId: string): Promise<LocalUser | null>;
}

export enum UserRepositoryErrorCode {
	InvalidInput = 1,
	DatabaseError = 2,
}

export class UserRepositoryError extends Error {
	constructor(readonly code: UserRepositoryErrorCode) {
		super();
		this.name = "UserRepositoryError";
	}
}

export class SqliteUserRepository implements UserRepository {
	constructor(private readonly database: BunSQLiteDatabase) {}

	async upsertIdentity(input: IdentityUserInput): Promise<LocalUser> {
		const now = new Date();
		return isValidIdentityInput(input)
			? this.database
					.insert(users)
					.values({
						id: crypto.randomUUID(),
						...input,
						createdAt: now,
						updatedAt: now,
					})
					.onConflictDoUpdate({
						target: [users.identityIssuer, users.identitySubject],
						set: {
							email: input.email,
							displayName: input.displayName,
							updatedAt: now,
						},
					})
					.returning(userSelection)
					.then(
						(rows) =>
							rows[0] ?? rejectUser(UserRepositoryErrorCode.DatabaseError),
					)
					.catch(() => rejectUser(UserRepositoryErrorCode.DatabaseError))
			: rejectUser(UserRepositoryErrorCode.InvalidInput);
	}

	async findById(userId: string): Promise<LocalUser | null> {
		return hasUserText(userId)
			? this.database
					.select(userSelection)
					.from(users)
					.where(eq(users.id, userId))
					.limit(1)
					.then((rows) => rows[0] ?? null)
					.catch(() => rejectUser(UserRepositoryErrorCode.DatabaseError))
			: rejectUser(UserRepositoryErrorCode.InvalidInput);
	}
}

const userSelection = {
	id: users.id,
	email: users.email,
	displayName: users.displayName,
};

type IdentityInputChecker = (input: IdentityUserInput) => boolean;

const hasIssuer: IdentityInputChecker = (input) =>
	hasUserText(input.identityIssuer);
const hasSubject: IdentityInputChecker = (input) =>
	hasUserText(input.identitySubject);
const hasValidEmail: IdentityInputChecker = (input) =>
	input.email === null || /^[^\s@]+@[^\s@]+$/.test(input.email);
const identityInputCheckers: readonly IdentityInputChecker[] = [
	hasIssuer,
	hasSubject,
	hasValidEmail,
];

export function isValidIdentityInput(input: IdentityUserInput): boolean {
	return identityInputCheckers.every((check) => check(input));
}

export function hasUserText(value: string): boolean {
	return value.trim().length > 0;
}

export function rejectUser(code: UserRepositoryErrorCode): Promise<never> {
	return Promise.reject(new UserRepositoryError(code));
}
