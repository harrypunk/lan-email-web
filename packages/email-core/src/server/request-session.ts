import type { StoredSession } from "./persistence/session-repository";
import { SESSION_COOKIE_NAME } from "./session-cookie";
import {
	SessionServiceError,
	SessionServiceErrorCode,
} from "./session-service";

export interface SessionReader {
	findActive(token: string): Promise<StoredSession | null>;
}

export function readSessionCookie(request: Request): string | null {
	const prefix = `${SESSION_COOKIE_NAME}=`;
	const cookie = (request.headers.get("cookie") ?? "")
		.split(";")
		.map((part) => part.trim())
		.find((part) => part.startsWith(prefix));
	return cookie === undefined ? null : cookie.slice(prefix.length);
}

export function currentSession(
	request: Request,
	sessions: SessionReader,
): Promise<StoredSession | null> {
	const token = readSessionCookie(request);
	return token === null
		? Promise.resolve(null)
		: sessions.findActive(token).catch((error: unknown) => {
				return error instanceof SessionServiceError &&
					error.code === SessionServiceErrorCode.InvalidInput
					? null
					: Promise.reject(error);
			});
}
