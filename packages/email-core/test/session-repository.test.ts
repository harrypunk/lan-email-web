import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import type { CreateSessionRecord } from "@email-core/server";
import {
	SessionRepositoryError,
	SessionRepositoryErrorCode,
	SqliteSessionRepository,
} from "@email-core/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

const tokenHash = "a".repeat(64);
const record: CreateSessionRecord = {
	id: "session-1",
	userId: "user-1",
	tokenHash,
	expiresAt: new Date("2026-12-08T13:00:00.000Z"),
	createdAt: new Date("2026-12-08T12:00:00.000Z"),
};

function createRepository() {
	const client = new Database(":memory:");
	const database = drizzle({ client });
	migrate(database, { migrationsFolder: "./drizzle/sqlite" });
	client.run(
		"INSERT INTO users (id, identity_issuer, identity_subject, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
		["user-1", "issuer", "subject", 0, 0],
	);
	return { client, repository: new SqliteSessionRepository(database) };
}

describe("SqliteSessionRepository", () => {
	test("creates and finds an active session without exposing its token hash", async () => {
		const { client, repository } = createRepository();
		const created = await repository.create(record);
		const found = await repository.findActiveByTokenHash(
			tokenHash,
			new Date("2026-12-08T12:30:00.000Z"),
		);

		expect(created).toEqual({
			id: "session-1",
			userId: "user-1",
			expiresAt: record.expiresAt,
			createdAt: record.createdAt,
		});
		expect(found).toEqual(created);
		expect(Object.keys(found ?? {})).not.toContain("tokenHash");
		client.close();
	});

	test("does not return expired sessions", async () => {
		const { client, repository } = createRepository();
		await repository.create(record);

		expect(
			await repository.findActiveByTokenHash(
				tokenHash,
				new Date("2026-12-08T13:00:00.000Z"),
			),
		).toBeNull();
		client.close();
	});

	test("deletes by token hash and rejects invalid hashes", async () => {
		const { client, repository } = createRepository();
		await repository.create(record);
		await repository.deleteByTokenHash(tokenHash);
		expect(
			await repository.findActiveByTokenHash(tokenHash, record.createdAt),
		).toBeNull();

		const error: unknown = await repository
			.deleteByTokenHash("invalid")
			.catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(SessionRepositoryError);
		expect(error).toMatchObject({
			code: SessionRepositoryErrorCode.InvalidInput,
		});
		client.close();
	});
});
