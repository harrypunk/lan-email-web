import { describe, expect, test } from "bun:test";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createPool } from "mysql2/promise";
import {
	AccountConnectionErrorCode,
	MysqlMailAccountConnectionRepository,
	MysqlMailAccountRepository,
	MysqlSessionRepository,
	MysqlUserRepository,
} from "../src/server";

const mysqlUrl = Bun.env.MYSQL_TEST_URL ?? "";

describe("MySQL persistence", () => {
	test.skipIf(mysqlUrl.length === 0)(
		"applies migrations and preserves identities, sessions, and ownership",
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
				const users = new MysqlUserRepository(drizzle(pool));
				const identity = {
					identityIssuer: "https://identity.example.test",
					identitySubject: "subject-1",
					email: "old@example.test",
					displayName: "Old Name",
				};
				const firstUser = await users.upsertIdentity(identity);
				const updatedUser = await users.upsertIdentity({
					...identity,
					email: "new@example.test",
					displayName: "New Name",
				});
				const otherUser = await users.upsertIdentity({
					...identity,
					identityIssuer: "https://other.example.test",
				});

				expect(updatedUser).toEqual({
					...firstUser,
					email: "new@example.test",
					displayName: "New Name",
				});
				expect(otherUser.id).not.toBe(firstUser.id);
				expect(await users.findById(firstUser.id)).toEqual(updatedUser);

				const sessions = new MysqlSessionRepository(drizzle(pool));
				const tokenHash = "a".repeat(64);
				const createdAt = new Date("2026-12-08T12:00:00.000Z");
				const expiresAt = new Date("2026-12-08T13:00:00.000Z");
				const createdSession = await sessions.create({
					id: "session-1",
					userId: firstUser.id,
					tokenHash,
					createdAt,
					expiresAt,
				});
				expect(createdSession).toEqual({
					id: "session-1",
					userId: firstUser.id,
					createdAt,
					expiresAt,
				});
				expect(Object.keys(createdSession)).not.toContain("tokenHash");
				expect(
					await sessions.findActiveByTokenHash(
						tokenHash,
						new Date("2026-12-08T12:30:00.000Z"),
					),
				).toEqual(createdSession);
				expect(
					await sessions.findActiveByTokenHash(tokenHash, expiresAt),
				).toBeNull();
				await sessions.deleteByTokenHash(tokenHash);
				expect(
					await sessions.findActiveByTokenHash(tokenHash, createdAt),
				).toBeNull();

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

				const connections = new MysqlMailAccountConnectionRepository(
					drizzle(pool),
				);
				const credential = {
					version: 1,
					algorithm: "A256GCM",
					iv: "dGVzdC1pdg",
					ciphertext: "ZW5jcnlwdGVk",
				} as const;
				await connections.createForUser("user-1", {
					accountId: account.id,
					imapHost: "imap.example.test",
					imapPort: 993,
					imapSecure: true,
					smtpHost: "smtp.example.test",
					smtpPort: 465,
					smtpSecure: true,
					username: "user@example.test",
					credential,
				});
				expect(await connections.findOwned(account.id, "user-1")).toMatchObject(
					{
						accountId: account.id,
						imapHost: "imap.example.test",
						smtpHost: "smtp.example.test",
						credential,
					},
				);
				const error: unknown = await connections
					.createForUser("user-2", {
						accountId: account.id,
						imapHost: "imap.example.test",
						imapPort: 993,
						imapSecure: true,
						smtpHost: "smtp.example.test",
						smtpPort: 465,
						smtpSecure: true,
						username: "user@example.test",
						credential,
					})
					.catch((caught: unknown) => caught);
				expect(error).toMatchObject({
					code: AccountConnectionErrorCode.AccountNotOwned,
				});

				await repository.deleteOwned(account.id, "user-2");
				expect(await repository.findOwned(account.id, "user-1")).toEqual(
					account,
				);
				expect(
					await connections.findOwned(account.id, "user-1"),
				).not.toBeNull();
				await repository.deleteOwned(account.id, "user-1");
				expect(await repository.findOwned(account.id, "user-1")).toBeNull();
				expect(await connections.findOwned(account.id, "user-1")).toBeNull();

				const provisioned = await repository.createWithConnection({
					id: crypto.randomUUID(),
					userId: "user-1",
					email: "provisioned@example.test",
					connection: {
						imapHost: "imap.example.test",
						imapPort: 993,
						imapSecure: true,
						smtpHost: "smtp.example.test",
						smtpPort: 465,
						smtpSecure: true,
						username: "provisioned@example.test",
						credential,
					},
				});
				expect(await repository.findOwned(provisioned.id, "user-1")).toEqual(
					provisioned,
				);
				expect(
					await connections.findOwned(provisioned.id, "user-1"),
				).toMatchObject({
					accountId: provisioned.id,
					imapHost: "imap.example.test",
					credential,
				});
			};

			return run().finally(async () => {
				await pool.query("DELETE FROM mail_accounts");
				await pool.query("DELETE FROM sessions");
				await pool.query("DELETE FROM users");
				await pool.end();
			});
		},
	);
});
