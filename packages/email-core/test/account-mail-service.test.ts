import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import type {
	ImapFolderLister,
	ImapMessageLister,
	ImapMessageReader,
	PlainTextMailSender,
	ServerAuthenticationInput,
} from "@email-core/server";
import {
	AccountMailService,
	AccountOperationError,
	AccountOperationErrorCode,
	encryptCredential,
	SqliteMailAccountConnectionRepository,
	SqliteMailAccountRepository,
} from "@email-core/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

const credentialKey = Buffer.alloc(32, 9).toString("base64");

async function createService(
	verifyAuthentication: (input: ServerAuthenticationInput) => Promise<void>,
	listFolders?: ImapFolderLister,
	listMessages?: ImapMessageLister,
	readMessage?: ImapMessageReader,
	sendMessage?: PlainTextMailSender,
) {
	const client = new Database(":memory:");
	const database = drizzle({ client });
	migrate(database, { migrationsFolder: "./drizzle/sqlite" });
	const accounts = new SqliteMailAccountRepository(database);
	const connections = new SqliteMailAccountConnectionRepository(database);
	const account = await accounts.create({
		userId: "user-1",
		email: "owner@example.test",
	});
	const credential = await encryptCredential(
		{ accountId: account.id, value: "secret-password" },
		credentialKey,
	);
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
	const service = new AccountMailService({
		accounts,
		connections,
		credentialKey,
		verifyAuthentication,
		listFolders,
		listMessages,
		readMessage,
		sendMessage,
	});
	return { account, client, service };
}

describe("AccountMailService", () => {
	test("decrypts an owned connection only inside the authentication call", async () => {
		let received: ServerAuthenticationInput | undefined;
		const { account, client, service } = await createService(async (input) => {
			received = input;
		});

		await service.verifyImap(account.id, "user-1");
		expect(received).toMatchObject({
			host: "imap.example.test",
			port: 993,
			secure: true,
			username: "user@example.test",
			password: "secret-password",
		});
		client.close();
	});

	test("rejects a different user before decryption or network access", async () => {
		let verifierCalled = false;
		const { account, client, service } = await createService(async () => {
			verifierCalled = true;
		});

		const error: unknown = await service
			.verifyImap(account.id, "user-2")
			.catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(AccountOperationError);
		expect(error).toMatchObject({
			code: AccountOperationErrorCode.AccountNotOwned,
		});
		expect(verifierCalled).toBe(false);
		client.close();
	});

	test("uses the same owned connection for folder listing", async () => {
		const folder = {
			path: "INBOX",
			name: "INBOX",
			delimiter: "/",
			subscribed: true,
		};
		const { account, client, service } = await createService(
			async () => {},
			async (input) => {
				expect(input.password).toBe("secret-password");
				return [folder];
			},
		);

		expect(await service.listFolders(account.id, "user-1")).toEqual([folder]);
		client.close();
	});

	test("passes page queries through the same owned connection", async () => {
		const page = {
			folder: "INBOX",
			total: 0,
			offset: 0,
			limit: 25,
			hasMore: false,
			messages: [],
		};
		const { account, client, service } = await createService(
			async () => {},
			undefined,
			async (input) => {
				expect(input).toMatchObject({
					folder: "INBOX",
					limit: 25,
					host: "imap.example.test",
					password: "secret-password",
				});
				return page;
			},
		);

		expect(
			await service.listMessages(account.id, "user-1", {
				folder: "INBOX",
				limit: 25,
			}),
		).toEqual(page);
		client.close();
	});

	test("passes UID reads through the same owned connection", async () => {
		const detail = {
			uid: 42,
			subject: "Plain text",
			from: [],
			receivedAt: null,
			flags: [],
			size: 128,
			text: "Hello",
		};
		const { account, client, service } = await createService(
			async () => {},
			undefined,
			undefined,
			async (input) => {
				expect(input).toMatchObject({
					folder: "INBOX",
					uid: 42,
					host: "imap.example.test",
					password: "secret-password",
				});
				return detail;
			},
		);

		expect(
			await service.readMessage(account.id, "user-1", {
				folder: "INBOX",
				uid: 42,
			}),
		).toEqual(detail);
		client.close();
	});

	test("sends plain text using the owned sender and SMTP connection", async () => {
		let smtpInput: unknown;
		let sentMessage: unknown;
		const { account, client, service } = await createService(
			async () => {},
			undefined,
			undefined,
			undefined,
			async (input, message) => {
				smtpInput = input;
				sentMessage = message;
			},
		);

		await service.sendMessage(account.id, "user-1", {
			to: ["recipient@example.test"],
			subject: "Proof",
			text: "Hello",
		});
		expect(smtpInput).toMatchObject({
			host: "smtp.example.test",
			port: 465,
			secure: true,
			username: "user@example.test",
			password: "secret-password",
		});
		expect(sentMessage).toMatchObject({
			from: "owner@example.test",
			to: ["recipient@example.test"],
			subject: "Proof",
			text: "Hello",
		});
		client.close();
	});
});
