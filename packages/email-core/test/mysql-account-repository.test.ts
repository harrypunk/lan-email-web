import { describe, expect, test } from "bun:test";
import { MysqlMailAccountRepository } from "@email-core/server";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createPool } from "mysql2/promise";

const mysqlUrl = Bun.env.MYSQL_TEST_URL ?? "";

describe("MysqlMailAccountRepository", () => {
	test.skipIf(mysqlUrl.length === 0)(
		"applies migrations and enforces ownership against MySQL",
		async () => {
			const pool = createPool({
				uri: mysqlUrl,
				connectionLimit: 2,
				timezone: "Z",
				// Disposable loopback test only; production needs TLS or a trusted server key.
				allowPublicKeyRetrieval: true,
			});
			const repository = new MysqlMailAccountRepository(drizzle(pool));

			const run = async () => {
				await migrate(drizzle(pool), {
					migrationsFolder: "./drizzle/mysql",
				});
				const account = await repository.create({
					userId: "user-1",
					email: "owner@example.test",
				});
				await repository.create({
					userId: "user-2",
					email: "other@example.test",
				});

				expect(await repository.listForUser("user-1")).toEqual([account]);
				expect(await repository.findOwned(account.id, "user-1")).toEqual(
					account,
				);
				expect(await repository.findOwned(account.id, "user-2")).toBeNull();
			};

			return run().finally(async () => {
				await pool.query("DELETE FROM mail_accounts");
				await pool.end();
			});
		},
	);
});
