import { describe, expect, test } from "bun:test";
import type { LocalUser } from "@lan-mail/email-core";
import type { StoredSession } from "@lan-mail/email-core/server";
import type {
	AuthHandlerDependencies,
	AuthSessionService,
} from "#/server/auth-handlers";
import { createAuthHandlers } from "#/server/auth-handlers";

const authenticated = {
	user: { id: "user-1", email: "user@example.test", displayName: "Test User" },
	token: "opaque-token",
	session: {
		id: "session-1",
		userId: "user-1",
		createdAt: new Date("2026-12-08T12:00:00.000Z"),
		expiresAt: new Date("2026-12-15T12:00:00.000Z"),
	},
};

function service(
	overrides: Partial<AuthSessionService> = {},
): AuthSessionService {
	return {
		beginLogin: () =>
			Promise.resolve("https://identity.example.test/oauth/authorize"),
		completeLogin: () => Promise.resolve(authenticated),
		logout: () => Promise.resolve(),
		...overrides,
	};
}

function dependencies(
	session: StoredSession | null = authenticated.session,
	user: LocalUser | null = authenticated.user,
): AuthHandlerDependencies {
	return {
		sessions: { findActive: () => Promise.resolve(session) },
		users: { findById: () => Promise.resolve(user) },
	};
}

function sessionRequest(): Request {
	return new Request("https://mail.test/auth/session", {
		headers: { cookie: `__Host-lan_mail_session=${"a".repeat(43)}` },
	});
}

describe("auth handlers", () => {
	test("redirects login to the identity provider", async () => {
		const response = await createAuthHandlers(
			service(),
			dependencies(),
		).login();
		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe(
			"https://identity.example.test/oauth/authorize",
		);
	});

	test("sets the issued session cookie after callback", async () => {
		const response = await createAuthHandlers(
			service(),
			dependencies(),
		).callback(
			new Request("https://mail.test/auth/callback?code=code&state=state"),
		);

		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe("/");
		expect(response.headers.get("set-cookie")).toContain(
			"__Host-lan_mail_session=opaque-token",
		);
		expect(response.headers.get("set-cookie")).toContain("HttpOnly");
	});

	test("returns public metadata for the current local user", async () => {
		let receivedUserId = "";
		const defaults = dependencies();
		const handlers = createAuthHandlers(service(), {
			...defaults,
			users: {
				findById: (userId) => {
					receivedUserId = userId;
					return Promise.resolve(authenticated.user);
				},
			},
		});

		const response = await handlers.session(sessionRequest());
		expect(receivedUserId).toBe("user-1");
		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(await response.json()).toEqual({ user: authenticated.user });
	});

	test("returns 401 when the session cookie is missing", async () => {
		const handlers = createAuthHandlers(service(), dependencies());
		const response = await handlers.session(
			new Request("https://mail.test/auth/session"),
		);
		expect(response.status).toBe(401);
	});

	test("returns 401 for an inactive session", async () => {
		const handlers = createAuthHandlers(service(), dependencies(null));
		const response = await handlers.session(sessionRequest());
		expect(response.status).toBe(401);
	});

	test("returns 401 when the session user no longer exists", async () => {
		const handlers = createAuthHandlers(
			service(),
			dependencies(authenticated.session, null),
		);
		const response = await handlers.session(sessionRequest());
		expect(response.status).toBe(401);
	});

	test("deletes the session and clears the cookie on logout", async () => {
		let deletedToken = "";
		const handlers = createAuthHandlers(
			service({
				logout: (token) => {
					deletedToken = token;
					return Promise.resolve();
				},
			}),
			dependencies(),
		);
		const response = await handlers.logout(
			new Request("https://mail.test/auth/logout", {
				method: "POST",
				headers: { cookie: "__Host-lan_mail_session=opaque-token" },
			}),
		);

		expect(deletedToken).toBe("opaque-token");
		expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
	});
});
