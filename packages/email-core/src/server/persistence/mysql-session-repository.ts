import { and, eq, getTableColumns, gt } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { mysqlSessions } from "./schema.mysql";
import type {
	CreateSessionRecord,
	SessionRepository,
	StoredSession,
} from "./session-repository";
import {
	isValidSessionDate,
	isValidSessionHash,
	isValidSessionRecord,
	rejectSession,
	SessionRepositoryErrorCode,
	toStoredSession,
} from "./session-repository";

export class MysqlSessionRepository implements SessionRepository {
	constructor(private readonly database: MySql2Database) {}

	create(input: CreateSessionRecord): Promise<StoredSession> {
		return isValidSessionRecord(input)
			? this.database
					.insert(mysqlSessions)
					.values(input)
					.then(() => toStoredSession(input))
					.catch(() => rejectSession(SessionRepositoryErrorCode.DatabaseError))
			: rejectSession(SessionRepositoryErrorCode.InvalidInput);
	}

	findActiveByTokenHash(
		tokenHash: string,
		now: Date,
	): Promise<StoredSession | null> {
		return isValidSessionHash(tokenHash) && isValidSessionDate(now)
			? this.database
					.select(sessionSelection)
					.from(mysqlSessions)
					.where(
						and(
							eq(mysqlSessions.tokenHash, tokenHash),
							gt(mysqlSessions.expiresAt, now),
						),
					)
					.limit(1)
					.then((rows) =>
						rows[0] === undefined ? null : toStoredSession(rows[0]),
					)
					.catch(() => rejectSession(SessionRepositoryErrorCode.DatabaseError))
			: rejectSession(SessionRepositoryErrorCode.InvalidInput);
	}

	deleteByTokenHash(tokenHash: string): Promise<void> {
		return isValidSessionHash(tokenHash)
			? this.database
					.delete(mysqlSessions)
					.where(eq(mysqlSessions.tokenHash, tokenHash))
					.then(() => undefined)
					.catch(() => rejectSession(SessionRepositoryErrorCode.DatabaseError))
			: rejectSession(SessionRepositoryErrorCode.InvalidInput);
	}
}

const { tokenHash: _tokenHash, ...sessionSelection } =
	getTableColumns(mysqlSessions);
