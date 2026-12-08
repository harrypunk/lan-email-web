import { describe, expect, test } from "bun:test";
import type { AuthSessionService } from "#/server/auth-handlers";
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

describe("auth handlers", () => {
	test("redirects login to the identity provider", async () => {
		const response = await createAuthHandlers(service()).login();
		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe(
			"https://identity.example.test/oauth/authorize",
		);
	});

	test("sets the issued session cookie after callback", async () => {
		const response = await createAuthHandlers(service()).callback(
			new Request("https://mail.test/auth/callback?code=code&state=state"),
		);

		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe("/");
		expect(response.headers.get("set-cookie")).toContain(
			"__Host-lan_mail_session=opaque-token",
		);
		expect(response.headers.get("set-cookie")).toContain("HttpOnly");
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
