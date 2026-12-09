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

export type AppEnvironment = Readonly<Record<string, string | undefined>>;

export interface AppPersistence {
	users: UserRepository;
	sessions: SessionRepository;
	accounts: MailAccountRepository;
	connections: MailAccountConnectionRepository;
	dispose(): Promise<void>;
}

type PersistenceFactory = (url: URL) => AppPersistence;

const persistenceFactories = new Map<string, PersistenceFactory>([
	["sqlite", sqlitePersistence],
	["mysql", mysqlPersistence],
]);

export function createPersistence(env: AppEnvironment): AppPersistence {
	const source = env.LAN_MAIL_DATABASE_URL?.trim() || "sqlite:./lan-mail.db";
	if (!URL.canParse(source)) {
		throw new Error("LAN_MAIL_DATABASE_URL must be a valid database URL.");
	}
	const url = new URL(source);
	const factory = persistenceFactories.get(url.protocol.slice(0, -1));
	if (factory === undefined) {
		throw new Error("Unsupported database URL scheme.");
	}
	return factory(url);
}

function sqlitePersistence(url: URL): AppPersistence {
	if (url.host || url.username || url.password || url.search || url.hash) {
		throw new Error("SQLite database URLs must contain only a file path.");
	}
	if (url.pathname.length === 0) {
		throw new Error("SQLite database URL must include a file path.");
	}
	const client = new Database(url.pathname);
	const database = drizzleSqlite({ client });
	return {
		users: new SqliteUserRepository(database),
		sessions: new SqliteSessionRepository(database),
		accounts: new SqliteMailAccountRepository(database),
		connections: new SqliteMailAccountConnectionRepository(database),
		dispose: async () => client.close(),
	};
}

function mysqlPersistence(url: URL): AppPersistence {
	const useTls = readTlsSetting(url);
	const connectionUrl = new URL(url.href);
	connectionUrl.searchParams.delete("tls");
	const pool = createPool({
		uri: connectionUrl.href,
		timezone: "Z",
		ssl: useTls ? { rejectUnauthorized: true } : undefined,
	});
	const database = drizzleMysql(pool);
	return {
		users: new MysqlUserRepository(database),
		sessions: new MysqlSessionRepository(database),
		accounts: new MysqlMailAccountRepository(database),
		connections: new MysqlMailAccountConnectionRepository(database),
		dispose: () => pool.end(),
	};
}

function readTlsSetting(url: URL): boolean {
	const value = url.searchParams.get("tls");
	if (value === null || value === "false") {
		return false;
	}
	if (value === "true") {
		return true;
	}
	throw new Error("Database URL tls must be true or false.");
}
