import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import {
	AccountProvisioningService,
	CredentialCipherErrorCode,
	decryptCredential,
	MailAccountRepositoryErrorCode,
	SqliteMailAccountConnectionRepository,
	SqliteMailAccountRepository,
} from "../src/server";

const credentialKey = Buffer.alloc(32, 7).toString("base64");
const input = {
	email: "owner@example.test",
	imapHost: "imap.example.test",
	imapPort: 993,
	imapSecure: true,
	smtpHost: "smtp.example.test",
	smtpPort: 465,
	smtpSecure: true,
	username: "user@example.test",
	password: "test-password",
};

function createService() {
	const client = new Database(":memory:");
	const database = drizzle({ client });
	migrate(database, { migrationsFolder: "./drizzle/sqlite" });
	const accounts = new SqliteMailAccountRepository(database);
	const connections = new SqliteMailAccountConnectionRepository(database);
	return {
		accounts,
		client,
		connections,
		service: new AccountProvisioningService({ accounts, credentialKey }),
	};
}

describe("AccountProvisioningService", () => {
	test("creates public account metadata and an encrypted connection atomically", async () => {
		const { client, connections, service } = createService();
		const account = await service.provision("user-1", input);
		const stored = await connections.findOwned(account.id, "user-1");

		expect(Object.keys(account).sort()).toEqual(["email", "id", "userId"]);
		expect(account).toMatchObject({
			userId: "user-1",
			email: input.email,
		});
		expect(stored).toMatchObject({
			accountId: account.id,
			imapHost: input.imapHost,
			smtpHost: input.smtpHost,
			username: input.username,
		});
		expect(stored && JSON.stringify(stored)).not.toContain(input.password);
		await expect(
			stored
				? decryptCredential(stored.credential, account.id, credentialKey)
				: Promise.resolve(null),
		).resolves.toBe(input.password);
		client.close();
	});

	test("rolls back account metadata when the connection insert fails", async () => {
		const { accounts, client, service } = createService();
		client.run(`
			CREATE TRIGGER reject_connection_insert
			BEFORE INSERT ON mail_account_connections
			BEGIN
				SELECT RAISE(ABORT, 'test connection failure');
			END;
		`);

		const error: unknown = await service
			.provision("user-1", input)
			.catch((caught: unknown) => caught);
		expect(error).toMatchObject({
			code: MailAccountRepositoryErrorCode.DatabaseError,
		});
		expect(await accounts.listForUser("user-1")).toEqual([]);
		client.close();
	});

	test("rejects an empty password before any database write", async () => {
		const { accounts, client, service } = createService();
		const error: unknown = await service
			.provision("user-1", { ...input, password: "" })
			.catch((caught: unknown) => caught);

		expect(error).toMatchObject({
			code: CredentialCipherErrorCode.InvalidInput,
		});
		expect(await accounts.listForUser("user-1")).toEqual([]);
		client.close();
	});
});
