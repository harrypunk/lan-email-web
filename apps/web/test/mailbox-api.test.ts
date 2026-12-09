import { describe, expect, test } from "bun:test";
import type { FetchImplementation } from "#/lib/http";
import {
	readFolders,
	readMessage,
	readMessages,
	sendMessage,
	verifyImap,
} from "#/lib/mailbox";

const folder = {
	path: "INBOX",
	name: "Inbox",
	delimiter: "/",
	subscribed: true,
};
const summary = {
	uid: 42,
	subject: "Proof",
	from: [],
	receivedAt: null,
	flags: [],
	size: 128,
};
const page = {
	folder: "INBOX",
	total: 1,
	offset: 0,
	limit: 25,
	hasMore: false,
	messages: [summary],
};

describe("mailbox API client", () => {
	test("reads and validates folders for an encoded account", async () => {
		let receivedUrl = "";
		const requestFetch: FetchImplementation = async (input) => {
			receivedUrl = String(input);
			return Response.json({ folders: [folder] });
		};
		expect(await readFolders("account 1", requestFetch)).toEqual([folder]);
		expect(receivedUrl).toBe("/api/accounts/account%201/folders");
	});

	test("encodes folder and pagination in message-page requests", async () => {
		let receivedUrl = "";
		const requestFetch: FetchImplementation = async (input) => {
			receivedUrl = String(input);
			return Response.json(page);
		};

		expect(
			await readMessages(
				"account-1",
				{ folder: "INBOX Archive", offset: 10, limit: 25 },
				requestFetch,
			),
		).toEqual(page);
		expect(receivedUrl).toBe(
			"/api/accounts/account-1/messages?folder=INBOX+Archive&offset=10&limit=25",
		);
	});

	test("maps message 404 to absence", async () => {
		const requestFetch: FetchImplementation = async () =>
			new Response(null, { status: 404 });
		expect(
			await readMessage("account-1", 42, "INBOX", requestFetch),
		).toBeNull();
	});

	test("reads and validates bounded plain-text and HTML message metadata", async () => {
		const detail = {
			...summary,
			text: "Plain text",
			html: "<p>Plain text</p>",
		};
		const requestFetch: FetchImplementation = async () => Response.json(detail);
		expect(await readMessage("account-1", 42, "INBOX", requestFetch)).toEqual(
			detail,
		);
	});

	test("rejects malformed message pages", async () => {
		const requestFetch: FetchImplementation = async () =>
			Response.json({ messages: [{ uid: "invalid" }] });
		await expect(
			readMessages("account-1", { folder: "INBOX" }, requestFetch),
		).rejects.toThrow("Invalid message-page response.");
	});

	test("posts plain-text compositions", async () => {
		let receivedBody = "";
		const input = {
			to: ["person@example.test"],
			subject: "Proof",
			text: "Hello",
		};
		const requestFetch: FetchImplementation = async (_input, init) => {
			receivedBody = String(init?.body ?? "");
			return new Response(null, { status: 204 });
		};

		await sendMessage("account-1", input, requestFetch);
		expect(JSON.parse(receivedBody)).toEqual(input);
	});

	test("posts IMAP verification", async () => {
		let receivedUrl = "";
		let receivedMethod = "";
		const requestFetch: FetchImplementation = async (input, init) => {
			receivedUrl = String(input);
			receivedMethod = init?.method ?? "GET";
			return new Response(null, { status: 204 });
		};

		await verifyImap("account-1", requestFetch);
		expect(receivedUrl).toBe("/api/accounts/account-1/verify");
		expect(receivedMethod).toBe("POST");
	});
});
