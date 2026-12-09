import { describe, expect, test } from "bun:test";
import type { SessionReader, StoredSession } from "@lan-mail/email-core/server";
import {
	AccountOperationError,
	AccountOperationErrorCode,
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

function service(
	overrides: Partial<MailHandlerService> = {},
): MailHandlerService {
	return {
		listFolders: () => Promise.resolve([folder]),
		...overrides,
	};
}

function sessions(
	session: StoredSession | null = activeSession,
): SessionReader {
	return { findActive: () => Promise.resolve(session) };
}

function authenticatedRequest(): Request {
	return new Request("https://mail.test/api/accounts/account-1/folders", {
		headers: { cookie: `__Host-lan_mail_session=${"a".repeat(43)}` },
	});
}

describe("mail handlers", () => {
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
