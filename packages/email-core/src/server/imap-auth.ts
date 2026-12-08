import type { Result } from "@email-core/result";
import { andThen, err, ok } from "@email-core/result";
import type { ImapFlowOptions } from "imapflow";
import { ImapFlow } from "imapflow";

const DEFAULT_TIMEOUT_MS = 15_000;

/** Server-only credentials. Never expose this input through UI APIs or logs. */
export interface ImapAuthenticationInput {
	host: string;
	port: number;
	secure: boolean;
	username: string;
	password: string;
	timeoutMs?: number;
}

export interface ImapVerificationClient {
	connect(): Promise<void>;
	close(): void;
}

export type ImapClientFactory = (
	options: ImapFlowOptions,
) => ImapVerificationClient;

export interface ImapAuthenticationError {
	readonly code: "invalid_config" | "authentication_failed";
}

export type ImapAuthenticationResult = Result<null, ImapAuthenticationError>;

/** Authenticate once using ImapFlow's verify-only mode, which logs out on success. */
export function verifyImapAuthentication(
	input: ImapAuthenticationInput,
	createClient: ImapClientFactory = (options) => new ImapFlow(options),
): Promise<ImapAuthenticationResult> {
	return andThen(toClientOptions(input), (options) =>
		andThen(createClientResult(options, createClient), connectClient),
	);
}

function toClientOptions(
	input: ImapAuthenticationInput,
): Result<ImapFlowOptions, ImapAuthenticationError> {
	const timeoutMs = input.timeoutMs ?? DEFAULT_TIMEOUT_MS;
	return isValidInput(input, timeoutMs)
		? ok({
				host: input.host,
				port: input.port,
				secure: input.secure,
				doSTARTTLS: true,
				auth: { user: input.username, pass: input.password },
				tls: { rejectUnauthorized: true },
				verifyOnly: true,
				disableAutoIdle: true,
				logger: false,
				connectionTimeout: timeoutMs,
				greetingTimeout: timeoutMs,
				socketTimeout: timeoutMs,
			})
		: err({ code: "invalid_config" });
}

type ImapInputChecker = (
	input: ImapAuthenticationInput,
	timeoutMs: number,
) => boolean;

const hasHost: ImapInputChecker = (input) => input.host.trim().length > 0;
const hasUsername: ImapInputChecker = (input) => input.username.length > 0;
const hasPassword: ImapInputChecker = (input) => input.password.length > 0;
const hasValidPort: ImapInputChecker = (input) =>
	Number.isInteger(input.port) && input.port >= 1 && input.port <= 65_535;
const hasValidTimeout: ImapInputChecker = (_input, timeoutMs) =>
	Number.isFinite(timeoutMs) && timeoutMs > 0;

const imapInputCheckers: readonly ImapInputChecker[] = [
	hasHost,
	hasUsername,
	hasPassword,
	hasValidPort,
	hasValidTimeout,
];

function isValidInput(
	input: ImapAuthenticationInput,
	timeoutMs: number,
): boolean {
	return imapInputCheckers.every((check) => check(input, timeoutMs));
}

function createClientResult(
	options: ImapFlowOptions,
	createClient: ImapClientFactory,
): Result<ImapVerificationClient, ImapAuthenticationError> {
	try {
		return ok(createClient(options));
	} catch {
		return err({ code: "authentication_failed" });
	}
}

async function connectClient(
	client: ImapVerificationClient,
): Promise<ImapAuthenticationResult> {
	try {
		await client.connect();
		return ok(null);
	} catch {
		client.close();
		return err({ code: "authentication_failed" });
	}
}
