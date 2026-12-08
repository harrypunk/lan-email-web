import type {
	AuthenticationError,
	ServerAuthenticationInput,
} from "@email-core/server/authentication";
import {
	DEFAULT_AUTHENTICATION_TIMEOUT_MS,
	isValidServerAuthentication,
	rejectAuthentication,
} from "@email-core/server/authentication";
import type { ImapFlowOptions } from "imapflow";
import { ImapFlow } from "imapflow";

export type ImapAuthenticationInput = ServerAuthenticationInput;

export interface ImapVerificationClient {
	connect(): Promise<void>;
	close(): void;
}

export type ImapClientFactory = (
	options: ImapFlowOptions,
) => ImapVerificationClient;

export type ImapAuthenticationError = AuthenticationError;

/** Authenticate once using ImapFlow's verify-only mode, which logs out on success. */
export function verifyImapAuthentication(
	input: ImapAuthenticationInput,
	createClient: ImapClientFactory = (options) => new ImapFlow(options),
): Promise<void> {
	const timeoutMs = input.timeoutMs ?? DEFAULT_AUTHENTICATION_TIMEOUT_MS;
	return isValidServerAuthentication(input, timeoutMs)
		? verifyClient(input, timeoutMs, createClient)
		: rejectAuthentication("invalid_config");
}

function verifyClient(
	input: ImapAuthenticationInput,
	timeoutMs: number,
	createClient: ImapClientFactory,
): Promise<void> {
	const options = toImapClientOptions(input, timeoutMs);
	return Promise.resolve()
		.then(() => createClient(options))
		.then((client) =>
			Promise.resolve()
				.then(() => client.connect())
				.catch(() => closeImapAfterFailure(client)),
		)
		.catch(() => rejectAuthentication("authentication_failed"));
}

export function toImapClientOptions(
	input: ImapAuthenticationInput,
	timeoutMs: number,
	behavior: { verifyOnly?: boolean; includeMailboxes?: boolean } = {},
): ImapFlowOptions {
	return {
		host: input.host,
		port: input.port,
		secure: input.secure,
		doSTARTTLS: true,
		auth: { user: input.username, pass: input.password },
		tls: { rejectUnauthorized: true },
		verifyOnly: behavior.verifyOnly ?? true,
		includeMailboxes: behavior.includeMailboxes ?? false,
		disableAutoIdle: true,
		logger: false,
		connectionTimeout: timeoutMs,
		greetingTimeout: timeoutMs,
		socketTimeout: timeoutMs,
	};
}

export function closeImapAfterFailure(
	client: ImapVerificationClient,
): Promise<never> {
	client.close();
	return rejectAuthentication("authentication_failed");
}
