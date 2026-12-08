import { describe, expect, test } from "bun:test";
import { AuthenticationError, listImapFolders } from "@email-core/server";
import type { ImapFlowOptions, ListResponse } from "imapflow";

const validInput = {
	host: "imap.example.test",
	port: 993,
	secure: true,
	username: "user@example.test",
	password: "secret-password",
} as const;

const folders: ListResponse[] = [
	{
		path: "INBOX",
		pathAsListed: "INBOX",
		name: "INBOX",
		delimiter: "/",
		parent: [],
		parentPath: "",
		flags: new Set(),
		listed: true,
		subscribed: true,
	},
	{
		path: "Sent",
		pathAsListed: "Sent",
		name: "Sent",
		delimiter: "/",
		parent: [],
		parentPath: "",
		flags: new Set(["\\Sent"]),
		specialUse: "\\Sent",
		listed: true,
		subscribed: true,
	},
];

describe("listImapFolders", () => {
	test("returns minimal folder metadata using a verify-only connection", async () => {
		let options: ImapFlowOptions | undefined;
		let connected = false;
		let closed = false;
		const result = await listImapFolders(validInput, (received) => {
			options = received;
			return {
				mailboxList: folders,
				connect: async () => {
					connected = true;
				},
				close: () => {
					closed = true;
				},
			};
		});

		expect(result).toEqual([
			{
				path: "INBOX",
				name: "INBOX",
				delimiter: "/",
				subscribed: true,
				specialUse: undefined,
			},
			{
				path: "Sent",
				name: "Sent",
				delimiter: "/",
				subscribed: true,
				specialUse: "\\Sent",
			},
		]);
		expect(options).toMatchObject({
			verifyOnly: true,
			includeMailboxes: true,
			doSTARTTLS: true,
			tls: { rejectUnauthorized: true },
			logger: false,
		});
		expect(connected).toBe(true);
		expect(closed).toBe(false);
	});

	test("closes failed folder connections with a sanitized error", async () => {
		let closed = false;
		const error: unknown = await listImapFolders(validInput, () => ({
			connect: () => Promise.reject(new Error(validInput.password)),
			close: () => {
				closed = true;
			},
		})).catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(AuthenticationError);
		expect(error).toMatchObject({ code: "authentication_failed" });
		expect((error as Error).message).not.toContain(validInput.password);
		expect(closed).toBe(true);
	});

	test("rejects invalid input before creating a folder client", async () => {
		let factoryCalled = false;
		const error: unknown = await listImapFolders(
			{ ...validInput, username: "" },
			() => {
				factoryCalled = true;
				return { connect: async () => {}, close: () => {} };
			},
		).catch((caught: unknown) => caught);

		expect(error).toMatchObject({ code: "invalid_config" });
		expect(factoryCalled).toBe(false);
	});
});
