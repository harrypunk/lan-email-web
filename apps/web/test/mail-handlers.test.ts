import { describe, expect, test } from "bun:test";
import type { SessionReader, StoredSession } from "@lan-mail/email-core/server";
import {
	AccountOperationError,
	AccountOperationErrorCode,
	AuthenticationError,
	MailReadError,
	MailReadErrorCode,
	MailSendError,
	MailSendErrorCode,
} from "@lan-mail/email-core/server";
import type { MailHandlerService } from "#/server/mail-handlers";
import { createMailHandlers } from "#/server/mail-handlers";

const activeSession = {
	id: "session-1",
	userId: "user-1",
	createdAt: new Date("2026-12-08T12:00:00.000Z"),
	expiresAt: new Date("2026-12-15T12:00:00.000Z"),
};
const folder = {
	path: "INBOX",
	name: "INBOX",
	delimiter: "/",
	subscribed: true,
};
const page = {
	folder: "INBOX",
	total: 0,
	offset: 0,
	limit: 50,
	hasMore: false,
	messages: [],
};
const detail = {
	uid: 42,
	subject: "Plain text",
	from: [],
	receivedAt: null,
	flags: [],
	size: 128,
	text: "Hello",
	html: "<p>Hello</p>",
};
const composition = {
	to: ["recipient@example.test"],
	subject: "Proof",
	text: "Hello",
};

function service(
	overrides: Partial<MailHandlerService> = {},
): MailHandlerService {
	return {
		verifyImap: () => Promise.resolve(),
		listFolders: () => Promise.resolve([folder]),
		listMessages: () => Promise.resolve(page),
		readMessage: () => Promise.resolve(detail),
		sendMessage: () => Promise.resolve(),
		...overrides,
	};
}

function sessions(
	session: StoredSession | null = activeSession,
): SessionReader {
	return { findActive: () => Promise.resolve(session) };
}

function authenticatedRequest(
	path = "/api/accounts/account-1/folders",
	method = "GET",
): Request {
	return new Request(`https://mail.test${path}`, {
		method,
		headers: { cookie: `__Host-lan_mail_session=${"a".repeat(43)}` },
	});
}

function sendRequest(body: string): Request {
	return new Request("https://mail.test/api/accounts/account-1/messages", {
		method: "POST",
		headers: {
			cookie: `__Host-lan_mail_session=${"a".repeat(43)}`,
			"content-type": "application/json",
		},
		body,
	});
}

describe("mail handlers", () => {
	test("verifies IMAP for the session user", async () => {
		let received: unknown;
		const handlers = createMailHandlers(
			service({
				verifyImap: (accountId, userId) => {
					received = { accountId, userId };
					return Promise.resolve();
				},
			}),
			sessions(),
		);

		const response = await handlers.verifyImap(
			authenticatedRequest("/api/accounts/account-1/verify", "POST"),
			"account-1",
		);
		expect(received).toEqual({ accountId: "account-1", userId: "user-1" });
		expect(response.status).toBe(204);
		expect(response.headers.get("cache-control")).toBe("no-store");
	});

	test("rejects an inactive session before IMAP verification", async () => {
		let verifierCalled = false;
		const handlers = createMailHandlers(
			service({
				verifyImap: () => {
					verifierCalled = true;
					return Promise.resolve();
				},
			}),
			sessions(null),
		);

		const response = await handlers.verifyImap(
			authenticatedRequest("/api/accounts/account-1/verify", "POST"),
			"account-1",
		);
		expect(response.status).toBe(401);
		expect(verifierCalled).toBe(false);
	});

	test("maps invalid verification configuration to 400", async () => {
		const handlers = createMailHandlers(
			service({
				verifyImap: () =>
					Promise.reject(new AuthenticationError("invalid_config")),
			}),
			sessions(),
		);

		const response = await handlers.verifyImap(
			authenticatedRequest("/api/accounts/account-1/verify", "POST"),
			"account-1",
		);
		expect(response.status).toBe(400);
	});

	test("maps upstream IMAP authentication failure to 502", async () => {
		const handlers = createMailHandlers(
			service({
				verifyImap: () =>
					Promise.reject(new AuthenticationError("authentication_failed")),
			}),
			sessions(),
		);

		const response = await handlers.verifyImap(
			authenticatedRequest("/api/accounts/account-1/verify", "POST"),
			"account-1",
		);
		expect(response.status).toBe(502);
	});

	test("rejects a missing session before folder access", async () => {
		let folderAccess = false;
		const handlers = createMailHandlers(
			service({
				listFolders: () => {
					folderAccess = true;
					return Promise.resolve([folder]);
				},
			}),
			sessions(),
		);

		const response = await handlers.listFolders(
			new Request("https://mail.test/api/accounts/account-1/folders"),
			"account-1",
		);
		expect(response.status).toBe(401);
		expect(folderAccess).toBe(false);
	});

	test("rejects an inactive session before folder access", async () => {
		let folderAccess = false;
		const handlers = createMailHandlers(
			service({
				listFolders: () => {
					folderAccess = true;
					return Promise.resolve([folder]);
				},
			}),
			sessions(null),
		);

		const response = await handlers.listFolders(
			authenticatedRequest(),
			"account-1",
		);
		expect(response.status).toBe(401);
		expect(folderAccess).toBe(false);
	});

	test("returns folders for the session user without caching", async () => {
		let access: string[] = [];
		const handlers = createMailHandlers(
			service({
				listFolders: (accountId, userId) => {
					access = [accountId, userId];
					return Promise.resolve([folder]);
				},
			}),
			sessions(),
		);

		const response = await handlers.listFolders(
			authenticatedRequest(),
			"account-1",
		);
		expect(access).toEqual(["account-1", "user-1"]);
		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(await response.json()).toEqual({ folders: [folder] });
	});

	test("returns a message page for the session user", async () => {
		let received: unknown;
		const handlers = createMailHandlers(
			service({
				listMessages: (accountId, userId, query) => {
					received = { accountId, userId, query };
					return Promise.resolve(page);
				},
			}),
			sessions(),
		);

		const response = await handlers.listMessages(
			authenticatedRequest(
				"/api/accounts/account-1/messages?folder=INBOX&offset=10&limit=25",
			),
			"account-1",
		);
		expect(received).toEqual({
			accountId: "account-1",
			userId: "user-1",
			query: { folder: "INBOX", offset: 10, limit: 25 },
		});
		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(await response.json()).toEqual(page);
	});

	test("rejects a message query without a folder before mail access", async () => {
		let messageAccess = false;
		const handlers = createMailHandlers(
			service({
				listMessages: () => {
					messageAccess = true;
					return Promise.resolve(page);
				},
			}),
			sessions(),
		);

		const response = await handlers.listMessages(
			authenticatedRequest("/api/accounts/account-1/messages"),
			"account-1",
		);
		expect(response.status).toBe(400);
		expect(messageAccess).toBe(false);
	});

	test("maps invalid message pagination to 400", async () => {
		let receivedLimit: number | undefined;
		const handlers = createMailHandlers(
			service({
				listMessages: (_accountId, _userId, query) => {
					receivedLimit = query.limit;
					return Promise.reject(
						new MailReadError(MailReadErrorCode.InvalidInput),
					);
				},
			}),
			sessions(),
		);

		const response = await handlers.listMessages(
			authenticatedRequest(
				"/api/accounts/account-1/messages?folder=INBOX&limit=invalid",
			),
			"account-1",
		);
		expect(Number.isNaN(receivedLimit)).toBe(true);
		expect(response.status).toBe(400);
	});

	test("rejects an inactive session before message access", async () => {
		let messageAccess = false;
		const handlers = createMailHandlers(
			service({
				listMessages: () => {
					messageAccess = true;
					return Promise.resolve(page);
				},
			}),
			sessions(null),
		);

		const response = await handlers.listMessages(
			authenticatedRequest("/api/accounts/account-1/messages?folder=INBOX"),
			"account-1",
		);
		expect(response.status).toBe(401);
		expect(messageAccess).toBe(false);
	});

	test("reads a plain-text message for the session user", async () => {
		let received: unknown;
		const handlers = createMailHandlers(
			service({
				readMessage: (accountId, userId, query) => {
					received = { accountId, userId, query };
					return Promise.resolve(detail);
				},
			}),
			sessions(),
		);

		const response = await handlers.readMessage(
			authenticatedRequest("/api/accounts/account-1/messages/42?folder=INBOX"),
			"account-1",
			"42",
		);
		expect(received).toEqual({
			accountId: "account-1",
			userId: "user-1",
			query: { folder: "INBOX", uid: 42 },
		});
		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(await response.json()).toEqual(detail);
	});

	test("rejects message reads without a folder before mail access", async () => {
		let messageAccess = false;
		const handlers = createMailHandlers(
			service({
				readMessage: () => {
					messageAccess = true;
					return Promise.resolve(detail);
				},
			}),
			sessions(),
		);

		const response = await handlers.readMessage(
			authenticatedRequest("/api/accounts/account-1/messages/42"),
			"account-1",
			"42",
		);
		expect(response.status).toBe(400);
		expect(messageAccess).toBe(false);
	});

	test("maps invalid message UIDs to 400", async () => {
		let receivedUid = 0;
		const handlers = createMailHandlers(
			service({
				readMessage: (_accountId, _userId, query) => {
					receivedUid = query.uid;
					return Promise.reject(
						new MailReadError(MailReadErrorCode.InvalidInput),
					);
				},
			}),
			sessions(),
		);

		const response = await handlers.readMessage(
			authenticatedRequest(
				"/api/accounts/account-1/messages/invalid?folder=INBOX",
			),
			"account-1",
			"invalid",
		);
		expect(Number.isNaN(receivedUid)).toBe(true);
		expect(response.status).toBe(400);
	});

	test("returns 404 when the requested message is absent", async () => {
		const handlers = createMailHandlers(
			service({ readMessage: () => Promise.resolve(null) }),
			sessions(),
		);

		const response = await handlers.readMessage(
			authenticatedRequest("/api/accounts/account-1/messages/42?folder=INBOX"),
			"account-1",
			"42",
		);
		expect(response.status).toBe(404);
	});

	test("maps bounded-read overflow to 422", async () => {
		const handlers = createMailHandlers(
			service({
				readMessage: () =>
					Promise.reject(new MailReadError(MailReadErrorCode.MessageTooLarge)),
			}),
			sessions(),
		);

		const response = await handlers.readMessage(
			authenticatedRequest("/api/accounts/account-1/messages/42?folder=INBOX"),
			"account-1",
			"42",
		);
		expect(response.status).toBe(422);
	});

	test("rejects an inactive session before reading a message", async () => {
		let messageAccess = false;
		const handlers = createMailHandlers(
			service({
				readMessage: () => {
					messageAccess = true;
					return Promise.resolve(detail);
				},
			}),
			sessions(null),
		);

		const response = await handlers.readMessage(
			authenticatedRequest("/api/accounts/account-1/messages/42?folder=INBOX"),
			"account-1",
			"42",
		);
		expect(response.status).toBe(401);
		expect(messageAccess).toBe(false);
	});

	test("sends plain text for the session user", async () => {
		let received: unknown;
		const handlers = createMailHandlers(
			service({
				sendMessage: (accountId, userId, input) => {
					received = { accountId, userId, input };
					return Promise.resolve();
				},
			}),
			sessions(),
		);

		const response = await handlers.sendMessage(
			sendRequest(JSON.stringify(composition)),
			"account-1",
		);
		expect(received).toEqual({
			accountId: "account-1",
			userId: "user-1",
			input: composition,
		});
		expect(response.status).toBe(204);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(await response.text()).toBe("");
	});

	test("rejects malformed JSON before sending", async () => {
		let senderCalled = false;
		const handlers = createMailHandlers(
			service({
				sendMessage: () => {
					senderCalled = true;
					return Promise.resolve();
				},
			}),
			sessions(),
		);

		const response = await handlers.sendMessage(sendRequest("{"), "account-1");
		expect(response.status).toBe(400);
		expect(senderCalled).toBe(false);
	});

	test("rejects invalid composition shapes before sending", async () => {
		let senderCalled = false;
		const handlers = createMailHandlers(
			service({
				sendMessage: () => {
					senderCalled = true;
					return Promise.resolve();
				},
			}),
			sessions(),
		);

		const response = await handlers.sendMessage(
			sendRequest(JSON.stringify({ to: "recipient@example.test", subject: 1 })),
			"account-1",
		);
		expect(response.status).toBe(400);
		expect(senderCalled).toBe(false);
	});

	test("maps invalid send input to 400", async () => {
		const handlers = createMailHandlers(
			service({
				sendMessage: () =>
					Promise.reject(new MailSendError(MailSendErrorCode.InvalidInput)),
			}),
			sessions(),
		);

		const response = await handlers.sendMessage(
			sendRequest(JSON.stringify(composition)),
			"account-1",
		);
		expect(response.status).toBe(400);
	});

	test("maps SMTP send failures to 502", async () => {
		const handlers = createMailHandlers(
			service({
				sendMessage: () =>
					Promise.reject(new MailSendError(MailSendErrorCode.SendFailed)),
			}),
			sessions(),
		);

		const response = await handlers.sendMessage(
			sendRequest(JSON.stringify(composition)),
			"account-1",
		);
		expect(response.status).toBe(502);
	});

	test("rejects an inactive session before sending", async () => {
		let senderCalled = false;
		const handlers = createMailHandlers(
			service({
				sendMessage: () => {
					senderCalled = true;
					return Promise.resolve();
				},
			}),
			sessions(null),
		);

		const response = await handlers.sendMessage(
			sendRequest(JSON.stringify(composition)),
			"account-1",
		);
		expect(response.status).toBe(401);
		expect(senderCalled).toBe(false);
	});

	test("maps an inaccessible account to 404", async () => {
		const handlers = createMailHandlers(
			service({
				listFolders: () =>
					Promise.reject(
						new AccountOperationError(
							AccountOperationErrorCode.AccountNotOwned,
						),
					),
			}),
			sessions(),
		);

		const response = await handlers.listFolders(
			authenticatedRequest(),
			"account-1",
		);
		expect(response.status).toBe(404);
	});

	test("does not disguise operational failures as missing accounts", async () => {
		const failure = new Error("storage unavailable");
		const handlers = createMailHandlers(
			service({ listFolders: () => Promise.reject(failure) }),
			sessions(),
		);

		const error: unknown = await handlers
			.listFolders(authenticatedRequest(), "account-1")
			.catch((caught: unknown) => caught);
		expect(error).toBe(failure);
	});
});
