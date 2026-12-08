import { Database } from "bun:sqlite";
import type {
	SessionRepository,
	UserRepository,
} from "@lan-mail/email-core/server";
import {
	MysqlSessionRepository,
	MysqlUserRepository,
	SqliteSessionRepository,
	SqliteUserRepository,
} from "@lan-mail/email-core/server";
import { drizzle as drizzleSqlite } from "drizzle-orm/bun-sqlite";
import { drizzle as drizzleMysql } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";

export interface AuthPersistence {
	users: UserRepository;
	sessions: SessionRepository;
}

export function createAuthPersistence(
	env: Readonly<Record<string, string | undefined>> = Bun.env,
): AuthPersistence {
	const mysqlUrl = env.LAN_MAIL_MYSQL_URL?.trim();
	return mysqlUrl
		? mysqlPersistence(mysqlUrl, env.LAN_MAIL_MYSQL_TLS === "true")
		: sqlitePersistence(env.LAN_MAIL_SQLITE_PATH ?? "./lan-mail.db");
}

function sqlitePersistence(path: string): AuthPersistence {
	const database = drizzleSqlite({ client: new Database(path) });
	return {
		users: new SqliteUserRepository(database),
		sessions: new SqliteSessionRepository(database),
	};
}

function mysqlPersistence(mysqlUrl: string, useTls: boolean): AuthPersistence {
	const pool = createPool({
		uri: mysqlUrl,
		timezone: "Z",
		ssl: useTls ? { rejectUnauthorized: true } : undefined,
	});
	const database = drizzleMysql(pool);
	return {
		users: new MysqlUserRepository(database),
		sessions: new MysqlSessionRepository(database),
	};
}
