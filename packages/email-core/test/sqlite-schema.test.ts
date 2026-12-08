import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

describe("SQLite mail account schema", () => {
	test("applies the generated migrations", () => {
		const client = new Database(":memory:");
		migrate(drizzle({ client }), { migrationsFolder: "./drizzle/sqlite" });

		const objects = client
			.query(
				"SELECT name, type FROM sqlite_master WHERE name IN ('mail_accounts', 'mail_account_connections', 'mail_accounts_user_id_index') ORDER BY name",
			)
			.all();
		expect(objects).toEqual([
			{ name: "mail_account_connections", type: "table" },
			{ name: "mail_accounts", type: "table" },
			{ name: "mail_accounts_user_id_index", type: "index" },
		]);
		client.close();
	});
});
