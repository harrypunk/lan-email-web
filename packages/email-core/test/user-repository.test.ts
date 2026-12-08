import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import {
	SqliteUserRepository,
	UserRepositoryError,
	UserRepositoryErrorCode,
} from "@email-core/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

const identity = {
	identityIssuer: "https://identity.example.test",
	identitySubject: "subject-1",
	email: "old@example.test",
	displayName: "Old Name",
};

function createRepository() {
	const client = new Database(":memory:");
	const database = drizzle({ client });
	migrate(database, { migrationsFolder: "./drizzle/sqlite" });
	return { client, repository: new SqliteUserRepository(database) };
}

describe("SqliteUserRepository", () => {
	test("upserts one identity and updates its public profile", async () => {
		const { client, repository } = createRepository();
		const first = await repository.upsertIdentity(identity);
		const updated = await repository.upsertIdentity({
			...identity,
			email: "new@example.test",
			displayName: "New Name",
		});

		expect(updated.id).toBe(first.id);
		expect(updated.email).toBe("new@example.test");
		expect(updated.displayName).toBe("New Name");
		expect(await repository.findById(first.id)).toEqual(updated);
		expect(client.query("SELECT COUNT(*) AS count FROM users").get()).toEqual({
			count: 1,
		});
		client.close();
	});

	test("does not merge the same subject from a different issuer", async () => {
		const { client, repository } = createRepository();
		const first = await repository.upsertIdentity(identity);
		const second = await repository.upsertIdentity({
			...identity,
			identityIssuer: "https://other.example.test",
		});

		expect(second.id).not.toBe(first.id);
		expect(client.query("SELECT COUNT(*) AS count FROM users").get()).toEqual({
			count: 2,
		});
		client.close();
	});

	test("rejects invalid identity input without a write", async () => {
		const { client, repository } = createRepository();
		const error: unknown = await repository
			.upsertIdentity({ ...identity, email: "invalid" })
			.catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(UserRepositoryError);
		expect(error).toMatchObject({
			code: UserRepositoryErrorCode.InvalidInput,
		});
		expect(client.query("SELECT COUNT(*) AS count FROM users").get()).toEqual({
			count: 0,
		});
		client.close();
	});
});
