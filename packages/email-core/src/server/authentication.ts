import { hasNonBlankText, isTcpPort } from "@email-core/server/validation";

export const DEFAULT_AUTHENTICATION_TIMEOUT_MS = 15_000;

/** Server-only credentials shared by protocol adapters. Never expose or log them. */
export interface ServerAuthenticationInput {
	host: string;
	port: number;
	secure: boolean;
	username: string;
	password: string;
	timeoutMs?: number;
}

export class AuthenticationError extends Error {
	constructor(readonly code: "invalid_config" | "authentication_failed") {
		super(
			code === "invalid_config"
				? "Invalid mail authentication configuration."
				: "Mail authentication failed.",
		);
		this.name = "AuthenticationError";
	}
}

export function rejectAuthentication(
	code: "invalid_config" | "authentication_failed",
): Promise<never> {
	return Promise.reject(new AuthenticationError(code));
}

export type ServerAuthenticationChecker = (
	input: ServerAuthenticationInput,
	timeoutMs: number,
) => boolean;

const hasHost: ServerAuthenticationChecker = (input) =>
	hasNonBlankText(input.host);
const hasUsername: ServerAuthenticationChecker = (input) =>
	input.username.length > 0;
const hasPassword: ServerAuthenticationChecker = (input) =>
	input.password.length > 0;
const hasValidPort: ServerAuthenticationChecker = (input) =>
	isTcpPort(input.port);
const hasValidTimeout: ServerAuthenticationChecker = (_input, timeoutMs) =>
	Number.isFinite(timeoutMs) && timeoutMs > 0;

export const serverAuthenticationCheckers: readonly ServerAuthenticationChecker[] =
	[hasHost, hasUsername, hasPassword, hasValidPort, hasValidTimeout];

export function isValidServerAuthentication(
	input: ServerAuthenticationInput,
	timeoutMs: number,
): boolean {
	return serverAuthenticationCheckers.every((check) => check(input, timeoutMs));
}
