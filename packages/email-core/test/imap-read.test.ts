import { describe, expect, test } from "bun:test";
import {
	MailReadError,
	MailReadErrorCode,
	readImapMessage,
} from "@email-core/server";
import type { FetchMessageObject, MailboxObject } from "imapflow";

const input = {
	host: "imap.example.test",
	port: 993,
	secure: true,
	username: "user@example.test",
	password: "secret-password",
	folder: "INBOX",
	uid: 42,
} as const;

const source = Buffer.from(
	"From: Alice <alice@example.test>\r\nSubject: Plain text proof\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nHello plain text",
);

const message: FetchMessageObject = {
	seq: 1,
	uid: 42,
	source,
	size: source.length,
	flags: new Set(),
	internalDate: new Date("2026-12-08T10:00:00.000Z"),
	envelope: {
		subject: "Plain text proof",
		from: [{ name: "Alice", address: "alice@example.test" }],
	},
};

function clientWithMessage(fetchResult: FetchMessageObject | false) {
	return {
		connect: async () => {},
		mailboxOpen: async () => ({}) as MailboxObject,
		fetchOne: async () => fetchResult,
		logout: async () => {},
		close: () => {},
	};
}

describe("readImapMessage", () => {
	test("reads and parses a bounded plain-text message with cleanup", async () => {
		let loggedOut = false;
		let closed = false;
		const result = await readImapMessage(input, () => ({
			connect: async () => {},
			mailboxOpen: async (_folder, options) => {
				expect(options).toEqual({ readOnly: true });
				return {} as MailboxObject;
			},
			fetchOne: async (uid, query, options) => {
				expect(uid).toBe("42");
				expect(query.source).toEqual({ maxLength: 1_000_000 });
				expect(options).toEqual({ uid: true });
				return message;
			},
			logout: async () => {
				loggedOut = true;
			},
			close: () => {
				closed = true;
			},
		}));

		expect(result).toMatchObject({
			uid: 42,
			subject: "Plain text proof",
			receivedAt: "2026-12-08T10:00:00.000Z",
		});
		expect(result?.text).toContain("Hello plain text");
		expect(loggedOut).toBe(true);
		expect(closed).toBe(true);
	});

	test("returns null for a missing UID", async () => {
		const result = await readImapMessage(input, () => clientWithMessage(false));
		expect(result).toBeNull();
	});

	test("rejects oversized sources before parsing", async () => {
		const error: unknown = await readImapMessage(input, () =>
			clientWithMessage({ ...message, size: 1_000_001 }),
		).catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(MailReadError);
		expect(error).toMatchObject({ code: MailReadErrorCode.MessageTooLarge });
	});

	test("rejects an invalid UID before creating a client", async () => {
		let factoryCalled = false;
		const error: unknown = await readImapMessage({ ...input, uid: 0 }, () => {
			factoryCalled = true;
			return clientWithMessage(message);
		}).catch((caught: unknown) => caught);

		expect(error).toMatchObject({ code: MailReadErrorCode.InvalidInput });
		expect(factoryCalled).toBe(false);
	});
});
