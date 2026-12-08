import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import type { IdentityProvider, LoginTransaction } from "@email-core/server";
import {
	IdentitySessionError,
	IdentitySessionErrorCode,
	IdentitySessionService,
	InMemoryLoginTransactionStore,
	SessionService,
	SqliteSessionRepository,
	SqliteUserRepository,
} from "@email-core/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

const transaction: LoginTransaction = {
	state: "state",
	nonce: "nonce",
	codeVerifier: "verifier",
	expiresAt: new Date("2026-12-08T13:00:00.000Z"),
};

function createService() {
	const client = new Database(":memory:");
	const database = drizzle({ client });
	migrate(database, { migrationsFolder: "./drizzle/sqlite" });
	const users = new SqliteUserRepository(database);
	const sessions = new SessionService({
		repository: new SqliteSessionRepository(database),
		now: () => new Date("2026-12-08T12:00:00.000Z"),
	});
	const identityProvider: IdentityProvider = {
		issuer: "https://identity.example.test",
		beginLogin: () =>
			Promise.resolve({
				authorizationUrl: "https://identity.example.test/oauth/authorize",
				transaction,
			}),
		completeLogin: () =>
			Promise.resolve({
				subject: "subject-1",
				email: "user@example.test",
				name: "Test User",
			}),
	};
	return {
		client,
		users,
		sessions,
		service: new IdentitySessionService({
			identityProvider,
			users,
			sessions,
			transactions: new InMemoryLoginTransactionStore(
				() => new Date("2026-12-08T12:00:00.000Z"),
			),
		}),
	};
}

describe("IdentitySessionService", () => {
	test("maps validated identity claims to one user and issues active sessions", async () => {
		const { client, users, sessions, service } = createService();
		const callback = `https://mail.test/callback?code=code&state=${transaction.state}`;
		expect(await service.beginLogin()).toBe(
			"https://identity.example.test/oauth/authorize",
		);
		const first = await service.completeLogin(callback);
		await service.beginLogin();
		const second = await service.completeLogin(callback);

		expect(first.user).toMatchObject({
			email: "user@example.test",
			displayName: "Test User",
		});
		expect(second.user.id).toBe(first.user.id);
		expect(first.session.id).not.toBe(second.session.id);
		expect(first.token).not.toBe(second.token);
		expect(await sessions.findActive(first.token)).toEqual(first.session);
		expect(await sessions.findActive(second.token)).toEqual(second.session);
		expect(client.query("SELECT COUNT(*) AS count FROM users").get()).toEqual({
			count: 1,
		});
		expect(
			client.query("SELECT COUNT(*) AS count FROM sessions").get(),
		).toEqual({ count: 2 });
		expect(await users.findById(first.user.id)).toEqual(first.user);
		client.close();
	});

	test("rejects a consumed callback before identity validation", async () => {
		const { client, service } = createService();
		const callback = `https://mail.test/callback?code=code&state=${transaction.state}`;
		await service.beginLogin();
		await service.completeLogin(callback);

		const error: unknown = await service
			.completeLogin(callback)
			.catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(IdentitySessionError);
		expect(error).toMatchObject({
			code: IdentitySessionErrorCode.InvalidLoginTransaction,
		});
		client.close();
	});
});
