import { sessions } from "@email-core/server/persistence/schema";
import { hasNonBlankText } from "@email-core/server/validation";
import { and, eq, gt } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";

export interface StoredSession {
	id: string;
	userId: string;
	expiresAt: Date;
	createdAt: Date;
}

export interface CreateSessionRecord extends StoredSession {
	tokenHash: string;
}

export interface SessionRepository {
	create(input: CreateSessionRecord): Promise<StoredSession>;
	findActiveByTokenHash(
		tokenHash: string,
		now: Date,
	): Promise<StoredSession | null>;
	deleteByTokenHash(tokenHash: string): Promise<void>;
}

export enum SessionRepositoryErrorCode {
	InvalidInput = 1,
	DatabaseError = 2,
}

export class SessionRepositoryError extends Error {
	constructor(readonly code: SessionRepositoryErrorCode) {
		super();
		this.name = "SessionRepositoryError";
	}
}

export class SqliteSessionRepository implements SessionRepository {
	constructor(private readonly database: BunSQLiteDatabase) {}

	async create(input: CreateSessionRecord): Promise<StoredSession> {
		return isValidRecord(input)
			? this.database
					.insert(sessions)
					.values(input)
					.then(() => toStoredSession(input))
					.catch(() => rejectSession(SessionRepositoryErrorCode.DatabaseError))
			: rejectSession(SessionRepositoryErrorCode.InvalidInput);
	}

	async findActiveByTokenHash(
		tokenHash: string,
		now: Date,
	): Promise<StoredSession | null> {
		return isValidHash(tokenHash) && isValidDate(now)
			? this.database
					.select(sessionSelection)
					.from(sessions)
					.where(
						and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)),
					)
					.limit(1)
					.then((rows) =>
						rows[0] === undefined ? null : toStoredSession(rows[0]),
					)
					.catch(() => rejectSession(SessionRepositoryErrorCode.DatabaseError))
			: rejectSession(SessionRepositoryErrorCode.InvalidInput);
	}

	async deleteByTokenHash(tokenHash: string): Promise<void> {
		return isValidHash(tokenHash)
			? this.database
					.delete(sessions)
					.where(eq(sessions.tokenHash, tokenHash))
					.then(() => undefined)
					.catch(() => rejectSession(SessionRepositoryErrorCode.DatabaseError))
			: rejectSession(SessionRepositoryErrorCode.InvalidInput);
	}
}

const sessionSelection = {
	id: sessions.id,
	userId: sessions.userId,
	expiresAt: sessions.expiresAt,
	createdAt: sessions.createdAt,
};

function toStoredSession(
	input: CreateSessionRecord | StoredSession,
): StoredSession {
	return {
		id: input.id,
		userId: input.userId,
		expiresAt: input.expiresAt,
		createdAt: input.createdAt,
	};
}

type SessionRecordChecker = (input: CreateSessionRecord) => boolean;

const hasId: SessionRecordChecker = (input) => hasNonBlankText(input.id);
const hasUser: SessionRecordChecker = (input) => hasNonBlankText(input.userId);
const hasValidHash: SessionRecordChecker = (input) =>
	isValidHash(input.tokenHash);
const hasValidDates: SessionRecordChecker = (input) =>
	isValidDate(input.createdAt) &&
	isValidDate(input.expiresAt) &&
	input.expiresAt.getTime() > input.createdAt.getTime();
const sessionRecordCheckers: readonly SessionRecordChecker[] = [
	hasId,
	hasUser,
	hasValidHash,
	hasValidDates,
];

function isValidRecord(input: CreateSessionRecord): boolean {
	return sessionRecordCheckers.every((check) => check(input));
}

function isValidHash(value: string): boolean {
	return /^[a-f0-9]{64}$/.test(value);
}

function isValidDate(value: Date): boolean {
	return Number.isFinite(value.getTime());
}

function rejectSession(code: SessionRepositoryErrorCode): Promise<never> {
	return Promise.reject(new SessionRepositoryError(code));
}
