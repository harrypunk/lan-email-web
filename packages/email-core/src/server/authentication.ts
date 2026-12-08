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

export interface AuthenticationError {
	readonly code: "invalid_config" | "authentication_failed";
}

export type ServerAuthenticationChecker = (
	input: ServerAuthenticationInput,
	timeoutMs: number,
) => boolean;

const hasHost: ServerAuthenticationChecker = (input) =>
	input.host.trim().length > 0;
const hasUsername: ServerAuthenticationChecker = (input) =>
	input.username.length > 0;
const hasPassword: ServerAuthenticationChecker = (input) =>
	input.password.length > 0;
const hasValidPort: ServerAuthenticationChecker = (input) =>
	Number.isInteger(input.port) && input.port >= 1 && input.port <= 65_535;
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
