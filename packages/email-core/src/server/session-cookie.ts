import type { IssuedSession } from "@email-core/server/session-service";

export const SESSION_COOKIE_NAME = "__Host-lan_mail_session";

export function createSessionCookie(issued: IssuedSession): string {
	const maxAgeSeconds = Math.max(
		0,
		Math.floor(
			(issued.session.expiresAt.getTime() -
				issued.session.createdAt.getTime()) /
				1000,
		),
	);
	return [
		`${SESSION_COOKIE_NAME}=${encodeURIComponent(issued.token)}`,
		"Path=/",
		"HttpOnly",
		"Secure",
		"SameSite=Lax",
		`Expires=${issued.session.expiresAt.toUTCString()}`,
		`Max-Age=${maxAgeSeconds}`,
	].join("; ");
}

export function clearSessionCookie(): string {
	return [
		`${SESSION_COOKIE_NAME}=`,
		"Path=/",
		"HttpOnly",
		"Secure",
		"SameSite=Lax",
		"Expires=Thu, 01 Jan 1970 00:00:00 GMT",
		"Max-Age=0",
	].join("; ");
}
