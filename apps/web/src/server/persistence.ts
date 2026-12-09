import { Database } from "bun:sqlite";
import type {
	MailAccountConnectionRepository,
	MailAccountRepository,
	SessionRepository,
	UserRepository,
} from "@lan-mail/email-core/server";
import {
	MysqlMailAccountConnectionRepository,
	MysqlMailAccountRepository,
	MysqlSessionRepository,
	MysqlUserRepository,
	SqliteMailAccountConnectionRepository,
	SqliteMailAccountRepository,
	SqliteSessionRepository,
	SqliteUserRepository,
} from "@lan-mail/email-core/server";
import { drizzle as drizzleSqlite } from "drizzle-orm/bun-sqlite";
import { drizzle as drizzleMysql } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";

export interface AppPersistence {
	users: UserRepository;
	sessions: SessionRepository;
	accounts: MailAccountRepository;
	connections: MailAccountConnectionRepository;
}

let persistence: AppPersistence | undefined;

export function getPersistence(): AppPersistence {
	if (persistence) {
		return persistence;
	}
	persistence = createPersistence();
	return persistence;
}

export function createPersistence(
	env: Readonly<Record<string, string | undefined>> = Bun.env,
): AppPersistence {
	const mysqlUrl = env.LAN_MAIL_MYSQL_URL?.trim();
	return mysqlUrl
		? mysqlPersistence(mysqlUrl, env.LAN_MAIL_MYSQL_TLS === "true")
		: sqlitePersistence(env.LAN_MAIL_SQLITE_PATH ?? "./lan-mail.db");
}

function sqlitePersistence(path: string): AppPersistence {
	const database = drizzleSqlite({ client: new Database(path) });
	return {
		users: new SqliteUserRepository(database),
		sessions: new SqliteSessionRepository(database),
		accounts: new SqliteMailAccountRepository(database),
		connections: new SqliteMailAccountConnectionRepository(database),
	};
}

function mysqlPersistence(mysqlUrl: string, useTls: boolean): AppPersistence {
	const pool = createPool({
		uri: mysqlUrl,
		timezone: "Z",
		ssl: useTls ? { rejectUnauthorized: true } : undefined,
	});
	const database = drizzleMysql(pool);
	return {
		users: new MysqlUserRepository(database),
		sessions: new MysqlSessionRepository(database),
		accounts: new MysqlMailAccountRepository(database),
		connections: new MysqlMailAccountConnectionRepository(database),
	};
}
