import { describe, expect, test } from "bun:test";
import type { SessionReader, StoredSession } from "@email-core/server";
import {
	currentSession,
	readSessionCookie,
	SessionServiceError,
	SessionServiceErrorCode,
} from "@email-core/server";

const session: StoredSession = {
	id: "session-1",
	userId: "user-1",
	createdAt: new Date("2026-12-08T12:00:00.000Z"),
	expiresAt: new Date("2026-12-15T12:00:00.000Z"),
};

describe("request session", () => {
	test("reads the host-only cookie and resolves its active session", async () => {
		let receivedToken = "";
		const sessions: SessionReader = {
			findActive: (token) => {
				receivedToken = token;
				return Promise.resolve(session);
			},
		};
		const request = new Request("https://mail.test", {
			headers: { cookie: "other=value; __Host-lan_mail_session=opaque-token" },
		});

		expect(readSessionCookie(request)).toBe("opaque-token");
		expect(await currentSession(request, sessions)).toEqual(session);
		expect(receivedToken).toBe("opaque-token");
	});

	test("returns null when the cookie is missing or malformed", async () => {
		const sessions: SessionReader = {
			findActive: () =>
				Promise.reject(
					new SessionServiceError(SessionServiceErrorCode.InvalidInput),
				),
		};
		const missing = new Request("https://mail.test");
		const malformed = new Request("https://mail.test", {
			headers: { cookie: "__Host-lan_mail_session=invalid" },
		});

		expect(await currentSession(missing, sessions)).toBeNull();
		expect(await currentSession(malformed, sessions)).toBeNull();
	});

	test("does not hide operational session failures", async () => {
		const failure = new Error("database unavailable");
		const sessions: SessionReader = {
			findActive: () => Promise.reject(failure),
		};
		const request = new Request("https://mail.test", {
			headers: { cookie: "__Host-lan_mail_session=opaque-token" },
		});

		const error: unknown = await currentSession(request, sessions).catch(
			(caught: unknown) => caught,
		);
		expect(error).toBe(failure);
	});
});
