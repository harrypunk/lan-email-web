import { Database } from "bun:sqlite";
import type {
	MailAccountConnectionRepository,
	MailAccountRepository,
	ParsedDatabaseUrl,
	SessionRepository,
	UserRepository,
} from "@lan-mail/email-core/server";
import {
	databaseConnectionUrl,
	MysqlMailAccountConnectionRepository,
	MysqlMailAccountRepository,
	MysqlSessionRepository,
	MysqlUserRepository,
	parseDatabaseUrl,
	SqliteMailAccountConnectionRepository,
	SqliteMailAccountRepository,
	SqliteSessionRepository,
	SqliteUserRepository,
	sqliteDatabasePath,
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

type PersistenceFactory = (database: ParsedDatabaseUrl) => AppPersistence;

const persistenceFactories = new Map<string, PersistenceFactory>([
	["sqlite", sqlitePersistence],
	["mysql", mysqlPersistence],
]);

export function createPersistence(env: AppEnvironment): AppPersistence {
	const database = parseDatabaseUrl(
		env.LAN_MAIL_DATABASE_URL?.trim() || "sqlite:./lan-mail.db",
	);
	const factory = persistenceFactories.get(database.driver);
	if (factory === undefined) {
		throw new Error("Unsupported database URL scheme.");
	}
	return factory(database);
}

function sqlitePersistence(databaseUrl: ParsedDatabaseUrl): AppPersistence {
	const client = new Database(sqliteDatabasePath(databaseUrl.url));
	const database = drizzleSqlite({ client });
	return {
		users: new SqliteUserRepository(database),
		sessions: new SqliteSessionRepository(database),
		accounts: new SqliteMailAccountRepository(database),
		connections: new SqliteMailAccountConnectionRepository(database),
		dispose: async () => client.close(),
	};
}

function mysqlPersistence(databaseUrl: ParsedDatabaseUrl): AppPersistence {
	const pool = createPool({
		uri: databaseConnectionUrl(databaseUrl.url).href,
		timezone: "Z",
		ssl: databaseUrl.useTls ? { rejectUnauthorized: true } : undefined,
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
