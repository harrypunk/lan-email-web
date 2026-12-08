import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import {
	MailAccountRepositoryError,
	MailAccountRepositoryErrorCode,
	SqliteMailAccountRepository,
} from "@email-core/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

function createRepository() {
	const client = new Database(":memory:");
	const database = drizzle({ client });
	migrate(database, { migrationsFolder: "./drizzle/sqlite" });
	return {
		client,
		repository: new SqliteMailAccountRepository(database),
	};
}

describe("SqliteMailAccountRepository", () => {
	test("creates and lists only the requested user's account metadata", async () => {
		const { client, repository } = createRepository();
		await repository.create({ userId: "user-1", email: "z@example.test" });
		await repository.create({ userId: "user-1", email: "a@example.test" });
		await repository.create({ userId: "user-2", email: "other@example.test" });

		const accounts = await repository.listForUser("user-1");
		expect(accounts.map((account) => account.email)).toEqual([
			"a@example.test",
			"z@example.test",
		]);
		expect(Object.keys(accounts[0] ?? {}).sort()).toEqual([
			"email",
			"id",
			"userId",
		]);
		expect(accounts.every((account) => account.userId === "user-1")).toBe(true);
		client.close();
	});

	test("enforces account ownership when reading by ID", async () => {
		const { client, repository } = createRepository();
		const account = await repository.create({
			userId: "user-1",
			email: "owner@example.test",
		});

		expect(await repository.findOwned(account.id, "user-1")).toEqual(account);
		expect(await repository.findOwned(account.id, "user-2")).toBeNull();
		client.close();
	});

	test("rejects invalid account input without a database write", async () => {
		const { client, repository } = createRepository();
		const error: unknown = await repository
			.create({ userId: "", email: "not-an-email" })
			.catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(MailAccountRepositoryError);
		expect(error).toMatchObject({
			code: MailAccountRepositoryErrorCode.InvalidInput,
		});
		const deletionError: unknown = await repository
			.deleteOwned("", "user-1")
			.catch((caught: unknown) => caught);
		expect(deletionError).toMatchObject({
			code: MailAccountRepositoryErrorCode.InvalidInput,
		});
		expect(await repository.listForUser("user-1")).toEqual([]);
		client.close();
	});

	test("maps database failures to a safe repository error", async () => {
		const { client, repository } = createRepository();
		client.close();

		const error: unknown = await repository
			.listForUser("user-1")
			.catch((caught: unknown) => caught);
		expect(error).toMatchObject({
			code: MailAccountRepositoryErrorCode.DatabaseError,
		});
	});
});
