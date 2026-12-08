import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import {
	SessionService,
	SessionServiceError,
	SessionServiceErrorCode,
	SqliteSessionRepository,
} from "@email-core/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

function createService(now: () => Date) {
	const client = new Database(":memory:");
	const database = drizzle({ client });
	migrate(database, { migrationsFolder: "./drizzle/sqlite" });
	client.run(
		"INSERT INTO users (id, identity_issuer, identity_subject, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
		["user-1", "issuer", "subject", 0, 0],
	);
	return {
		client,
		service: new SessionService({
			repository: new SqliteSessionRepository(database),
			now,
		}),
	};
}

describe("SessionService", () => {
	test("issues an opaque token and stores only its SHA-256 hash", async () => {
		const now = new Date("2026-12-08T12:00:00.000Z");
		const { client, service } = createService(() => now);

		const issued = await service.create("user-1");
		expect(issued.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
		expect(issued.session.userId).toBe("user-1");
		expect(issued.session.expiresAt.toISOString()).toBe(
			"2026-12-15T12:00:00.000Z",
		);
		expect(await service.findActive(issued.token)).toEqual(issued.session);

		const stored = client
			.query("SELECT token_hash FROM sessions WHERE id = ?")
			.get(issued.session.id) as { token_hash: string };
		expect(stored.token_hash).toMatch(/^[a-f0-9]{64}$/);
		expect(stored.token_hash).not.toBe(issued.token);

		await service.delete(issued.token);
		expect(await service.findActive(issued.token)).toBeNull();
		client.close();
	});

	test("does not return a session after expiry", async () => {
		let now = new Date("2026-12-08T12:00:00.000Z");
		const { client, service } = createService(() => now);
		const issued = await service.create("user-1");
		now = new Date("2026-12-16T12:00:00.000Z");

		expect(await service.findActive(issued.token)).toBeNull();
		client.close();
	});

	test("rejects malformed tokens before hashing or lookup", async () => {
		const now = new Date("2026-12-08T12:00:00.000Z");
		const { client, service } = createService(() => now);
		const error: unknown = await service
			.findActive("invalid")
			.catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(SessionServiceError);
		expect(error).toMatchObject({
			code: SessionServiceErrorCode.InvalidInput,
		});
		client.close();
	});
});
