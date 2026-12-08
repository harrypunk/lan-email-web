import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

describe("SQLite identity and session schema", () => {
	test("enforces identity uniqueness and cascades session deletion", () => {
		const client = new Database(":memory:");
		client.exec("PRAGMA foreign_keys = ON");
		migrate(drizzle({ client }), { migrationsFolder: "./drizzle/sqlite" });
		client.run(
			"INSERT INTO users (id, identity_issuer, identity_subject, email, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
			["user-1", "issuer", "subject", null, null, 0, 0],
		);
		client.run(
			"INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
			["session-1", "user-1", "hash-1", 1, 0],
		);

		expect(() =>
			client.run(
				"INSERT INTO users (id, identity_issuer, identity_subject, email, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
				["user-2", "issuer", "subject", null, null, 0, 0],
			),
		).toThrow();

		client.run("DELETE FROM users WHERE id = ?", ["user-1"]);
		expect(
			client.query("SELECT COUNT(*) AS count FROM sessions").get(),
		).toEqual({ count: 0 });
		client.close();
	});
});
