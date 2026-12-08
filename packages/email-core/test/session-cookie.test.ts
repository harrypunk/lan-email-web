import { describe, expect, test } from "bun:test";
import type { IssuedSession } from "@email-core/server";
import {
	clearSessionCookie,
	createSessionCookie,
	SESSION_COOKIE_NAME,
} from "@email-core/server";

const issued: IssuedSession = {
	token: "opaque-token",
	session: {
		id: "session-1",
		userId: "user-1",
		createdAt: new Date("2026-12-08T12:00:00.000Z"),
		expiresAt: new Date("2026-12-15T12:00:00.000Z"),
	},
};

describe("session cookie", () => {
	test("uses a secure host-only cookie with explicit expiry", () => {
		const cookie = createSessionCookie(issued);

		expect(cookie).toContain(`${SESSION_COOKIE_NAME}=opaque-token`);
		expect(cookie).toContain("Path=/");
		expect(cookie).toContain("HttpOnly");
		expect(cookie).toContain("Secure");
		expect(cookie).toContain("SameSite=Lax");
		expect(cookie).toContain("Expires=Tue, 15 Dec 2026 12:00:00 GMT");
		expect(cookie).toContain("Max-Age=604800");
		expect(cookie).not.toContain("Domain=");
	});

	test("clears the same host-only cookie immediately", () => {
		const cookie = clearSessionCookie();

		expect(cookie).toContain(`${SESSION_COOKIE_NAME}=;`);
		expect(cookie).toContain("Path=/");
		expect(cookie).toContain("HttpOnly");
		expect(cookie).toContain("Secure");
		expect(cookie).toContain("SameSite=Lax");
		expect(cookie).toContain("Max-Age=0");
		expect(cookie).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
	});
});
