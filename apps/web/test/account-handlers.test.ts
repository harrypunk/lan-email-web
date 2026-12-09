import { describe, expect, test } from "bun:test";
import type { SessionReader, StoredSession } from "@lan-mail/email-core/server";
import {
	MailAccountRepositoryError,
	MailAccountRepositoryErrorCode,
} from "@lan-mail/email-core/server";
import type { AccountHandlerRepository } from "#/server/account-handlers";
import { createAccountHandlers } from "#/server/account-handlers";

const activeSession = {
	id: "session-1",
	userId: "user-1",
	createdAt: new Date("2026-12-08T12:00:00.000Z"),
	expiresAt: new Date("2026-12-15T12:00:00.000Z"),
};
const account = {
	id: "account-1",
	userId: "user-1",
	email: "owner@example.test",
};

function repository(
	overrides: Partial<AccountHandlerRepository> = {},
): AccountHandlerRepository {
	return {
		listForUser: () => Promise.resolve([account]),
		deleteOwned: () => Promise.resolve(),
		...overrides,
	};
}

function sessions(
	session: StoredSession | null = activeSession,
): SessionReader {
	return { findActive: () => Promise.resolve(session) };
}

function request(): Request {
	return new Request("https://mail.test/api/accounts", {
		headers: { cookie: `__Host-lan_mail_session=${"a".repeat(43)}` },
	});
}

describe("account handlers", () => {
	test("lists accounts for the session user without caching", async () => {
		let receivedUserId = "";
		const handlers = createAccountHandlers(
			repository({
				listForUser: (userId) => {
					receivedUserId = userId;
					return Promise.resolve([account]);
				},
			}),
			sessions(),
		);

		const response = await handlers.listAccounts(request());
		expect(receivedUserId).toBe("user-1");
		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(await response.json()).toEqual({ accounts: [account] });
	});

	test("rejects missing sessions before listing accounts", async () => {
		let repositoryCalled = false;
		const handlers = createAccountHandlers(
			repository({
				listForUser: () => {
					repositoryCalled = true;
					return Promise.resolve([account]);
				},
			}),
			sessions(null),
		);

		const response = await handlers.listAccounts(request());
		expect(response.status).toBe(401);
		expect(repositoryCalled).toBe(false);
	});

	test("deletes only through the owned repository operation", async () => {
		let received: unknown;
		const handlers = createAccountHandlers(
			repository({
				deleteOwned: (accountId, userId) => {
					received = { accountId, userId };
					return Promise.resolve();
				},
			}),
			sessions(),
		);

		const response = await handlers.deleteAccount(request(), "account-1");
		expect(received).toEqual({ accountId: "account-1", userId: "user-1" });
		expect(response.status).toBe(204);
		expect(response.headers.get("cache-control")).toBe("no-store");
	});

	test("rejects inactive sessions before deletion", async () => {
		let repositoryCalled = false;
		const handlers = createAccountHandlers(
			repository({
				deleteOwned: () => {
					repositoryCalled = true;
					return Promise.resolve();
				},
			}),
			sessions(null),
		);

		const response = await handlers.deleteAccount(request(), "account-1");
		expect(response.status).toBe(401);
		expect(repositoryCalled).toBe(false);
	});

	test("maps invalid account repository input to 400", async () => {
		const handlers = createAccountHandlers(
			repository({
				deleteOwned: () =>
					Promise.reject(
						new MailAccountRepositoryError(
							MailAccountRepositoryErrorCode.InvalidInput,
						),
					),
			}),
			sessions(),
		);

		const response = await handlers.deleteAccount(request(), "");
		expect(response.status).toBe(400);
	});
});
