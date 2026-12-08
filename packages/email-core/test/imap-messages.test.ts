import { describe, expect, test } from "bun:test";
import {
	listImapMessages,
	MailReadError,
	MailReadErrorCode,
} from "@email-core/server";
import type {
	FetchMessageObject,
	ImapFlowOptions,
	MailboxObject,
} from "imapflow";

const input = {
	host: "imap.example.test",
	port: 993,
	secure: true,
	username: "user@example.test",
	password: "secret-password",
	folder: "INBOX",
	offset: 0,
	limit: 2,
} as const;

const messages: FetchMessageObject[] = [
	{
		seq: 2,
		uid: 2002,
		size: 128,
		flags: new Set(["\\Seen"]),
		internalDate: "2026-12-07T10:00:00.000Z",
		envelope: {
			subject: "Older",
			from: [{ name: "Alice", address: "alice@example.test" }],
		},
	},
	{
		seq: 3,
		uid: 2003,
		size: 256,
		flags: new Set(),
		internalDate: new Date("2026-12-08T10:00:00.000Z"),
		envelope: { subject: "Newest", from: [] },
	},
];

describe("listImapMessages", () => {
	test("fetches a bounded newest-first metadata page with cleanup", async () => {
		let options: ImapFlowOptions | undefined;
		let range: string | undefined;
		let loggedOut = false;
		let closed = false;
		const result = await listImapMessages(input, (receivedOptions) => {
			options = receivedOptions;
			return {
				connect: async () => {},
				mailboxOpen: async (folder, openOptions) => {
					expect(folder).toBe("INBOX");
					expect(openOptions).toEqual({ readOnly: true });
					return { exists: 3 } as MailboxObject;
				},
				fetchAll: async (receivedRange, query) => {
					range = receivedRange;
					expect(query).toEqual({
						uid: true,
						flags: true,
						internalDate: true,
						size: true,
						envelope: true,
					});
					return messages;
				},
				logout: async () => {
					loggedOut = true;
				},
				close: () => {
					closed = true;
				},
			};
		});

		expect(range).toBe("2:3");
		expect(options).toMatchObject({ verifyOnly: false, logger: false });
		expect(result).toMatchObject({
			folder: "INBOX",
			total: 3,
			offset: 0,
			limit: 2,
			hasMore: true,
		});
		expect(result.messages.map((message) => message.uid)).toEqual([2003, 2002]);
		expect(result.messages[0]).toMatchObject({
			subject: "Newest",
			receivedAt: "2026-12-08T10:00:00.000Z",
			size: 256,
		});
		expect(loggedOut).toBe(true);
		expect(closed).toBe(true);
	});

	test("does not fetch an empty page", async () => {
		let fetchCalled = false;
		const result = await listImapMessages(input, () => ({
			connect: async () => {},
			mailboxOpen: async () => ({ exists: 0 }) as MailboxObject,
			fetchAll: async () => {
				fetchCalled = true;
				return [];
			},
			logout: async () => {},
			close: () => {},
		}));

		expect(result.messages).toEqual([]);
		expect(result.hasMore).toBe(false);
		expect(fetchCalled).toBe(false);
	});

	test("rejects invalid pages before creating a client", async () => {
		let factoryCalled = false;
		const error: unknown = await listImapMessages(
			{ ...input, limit: 101 },
			() => {
				factoryCalled = true;
				throw new Error("Factory must not be called");
			},
		).catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(MailReadError);
		expect(error).toMatchObject({ code: MailReadErrorCode.InvalidInput });
		expect(factoryCalled).toBe(false);
	});
});
