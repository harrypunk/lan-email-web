import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import type { MailAccountConnectionInput } from "@email-core/server";
import {
	AccountConnectionError,
	AccountConnectionErrorCode,
	SqliteMailAccountConnectionRepository,
	SqliteMailAccountRepository,
} from "@email-core/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

const credential = {
	version: 1,
	algorithm: "A256GCM",
	iv: "dGVzdC1pdg",
	ciphertext: "ZW5jcnlwdGVk",
} as const;

const connection: MailAccountConnectionInput = {
	accountId: "",
	imapHost: "imap.example.test",
	imapPort: 993,
	imapSecure: true,
	smtpHost: "smtp.example.test",
	smtpPort: 465,
	smtpSecure: true,
	username: "user@example.test",
	credential,
};

function createRepositories() {
	const client = new Database(":memory:");
	const database = drizzle({ client });
	migrate(database, { migrationsFolder: "./drizzle/sqlite" });
	return {
		client,
		accounts: new SqliteMailAccountRepository(database),
		connections: new SqliteMailAccountConnectionRepository(database),
	};
}

describe("SqliteMailAccountConnectionRepository", () => {
	test("creates and reads an encrypted connection for the account owner", async () => {
		const { client, accounts, connections } = createRepositories();
		const account = await accounts.create({
			userId: "user-1",
			email: "owner@example.test",
		});

		await connections.createForUser("user-1", {
			...connection,
			accountId: account.id,
		});
		const stored = await connections.findOwned(account.id, "user-1");

		expect(stored).toMatchObject({
			accountId: account.id,
			imapHost: connection.imapHost,
			imapPort: connection.imapPort,
			smtpHost: connection.smtpHost,
			smtpPort: connection.smtpPort,
			username: connection.username,
			credential,
		});
		expect(stored?.createdAt).toBeInstanceOf(Date);
		expect(stored?.updatedAt).toBeInstanceOf(Date);
		client.close();
	});

	test("rejects writes and reads for a different local user", async () => {
		const { client, accounts, connections } = createRepositories();
		const account = await accounts.create({
			userId: "user-1",
			email: "owner@example.test",
		});
		const error: unknown = await connections
			.createForUser("user-2", { ...connection, accountId: account.id })
			.catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(AccountConnectionError);
		expect(error).toMatchObject({
			code: AccountConnectionErrorCode.AccountNotOwned,
		});
		expect(await connections.findOwned(account.id, "user-1")).toBeNull();
		expect(await connections.findOwned(account.id, "user-2")).toBeNull();
		client.close();
	});

	test("deletes only owned accounts and cascades connection removal", async () => {
		const { client, accounts, connections } = createRepositories();
		const account = await accounts.create({
			userId: "user-1",
			email: "owner@example.test",
		});
		await connections.createForUser("user-1", {
			...connection,
			accountId: account.id,
		});

		await accounts.deleteOwned(account.id, "user-2");
		expect(await accounts.findOwned(account.id, "user-1")).toEqual(account);
		expect(await connections.findOwned(account.id, "user-1")).not.toBeNull();

		await accounts.deleteOwned(account.id, "user-1");
		expect(await accounts.findOwned(account.id, "user-1")).toBeNull();
		expect(await connections.findOwned(account.id, "user-1")).toBeNull();
		client.close();
	});

	test("rejects invalid connection data before a write", async () => {
		const { client, accounts, connections } = createRepositories();
		const account = await accounts.create({
			userId: "user-1",
			email: "owner@example.test",
		});
		const error: unknown = await connections
			.createForUser("user-1", {
				...connection,
				accountId: account.id,
				credential: { ...credential, iv: "" },
			})
			.catch((caught: unknown) => caught);

		expect(error).toMatchObject({
			code: AccountConnectionErrorCode.InvalidInput,
		});
		expect(await connections.findOwned(account.id, "user-1")).toBeNull();
		client.close();
	});
});
