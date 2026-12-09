import { Database } from "bun:sqlite";
import { drizzle as drizzleSqlite } from "drizzle-orm/bun-sqlite";
import { migrate as migrateSqlite } from "drizzle-orm/bun-sqlite/migrator";
import { drizzle as drizzleMysql } from "drizzle-orm/mysql2";
import { migrate as migrateMysql } from "drizzle-orm/mysql2/migrator";
import { createPool } from "mysql2/promise";
import type { ParsedDatabaseUrl } from "../src/server/database-url";
import {
	databaseConnectionUrl,
	parseDatabaseUrl,
	sqliteDatabasePath,
} from "../src/server/database-url";

type MigrationRunner = (database: ParsedDatabaseUrl) => Promise<void>;

const migrationRunners = new Map<string, MigrationRunner>([
	["sqlite", runSqliteMigrations],
	["mysql", runMysqlMigrations],
]);

const database = parseDatabaseUrl(
	Bun.env.LAN_MAIL_DATABASE_URL?.trim() || "sqlite:./lan-mail.db",
);
const runner = migrationRunners.get(database.driver);
if (runner === undefined) {
	throw new Error("Unsupported database URL scheme.");
}
await runner(database);
console.log(`Database migrations applied: ${database.driver}`);

async function runSqliteMigrations(database: ParsedDatabaseUrl): Promise<void> {
	const client = new Database(sqliteDatabasePath(database.url));
	try {
		migrateSqlite(drizzleSqlite({ client }), {
			migrationsFolder: "./drizzle/sqlite",
		});
	} finally {
		client.close();
	}
}

async function runMysqlMigrations(database: ParsedDatabaseUrl): Promise<void> {
	const pool = createPool({
		uri: databaseConnectionUrl(database.url).href,
		timezone: "Z",
		ssl: database.useTls ? { rejectUnauthorized: true } : undefined,
	});
	try {
		await migrateMysql(drizzleMysql(pool), {
			migrationsFolder: "./drizzle/mysql",
		});
	} finally {
		await pool.end();
	}
}
