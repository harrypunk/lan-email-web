import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

const databasePath = Bun.env.LAN_MAIL_SQLITE_PATH ?? "./lan-mail.db";
const client = new Database(databasePath);
migrate(drizzle({ client }), { migrationsFolder: "./drizzle/sqlite" });
client.close();
console.log(`SQLite migrations applied: ${databasePath}`);
