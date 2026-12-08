import type { Result } from "@email-core/result";
import { andThen, err, fromPromise, ok } from "@email-core/result";
import type {
	AuthenticationError,
	ServerAuthenticationInput,
} from "@email-core/server/authentication";
import {
	DEFAULT_AUTHENTICATION_TIMEOUT_MS,
	isValidServerAuthentication,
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

export type ImapAuthenticationResult = Result<null, ImapAuthenticationError>;

const authenticationFailure: ImapAuthenticationError = {
	code: "authentication_failed",
};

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
	const timeoutMs = input.timeoutMs ?? DEFAULT_AUTHENTICATION_TIMEOUT_MS;
	return isValidServerAuthentication(input, timeoutMs)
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

function createClientResult(
	options: ImapFlowOptions,
	createClient: ImapClientFactory,
): Promise<Result<ImapVerificationClient, ImapAuthenticationError>> {
	return fromPromise(
		() => createClient(options),
		() => authenticationFailure,
	);
}

function connectClient(
	client: ImapVerificationClient,
): Promise<ImapAuthenticationResult> {
	return andThen(
		fromPromise(
			() => client.connect(),
			() => closeAfterFailure(client),
		),
		() => ok(null),
	);
}

function closeAfterFailure(
	client: ImapVerificationClient,
): ImapAuthenticationError {
	client.close();
	return authenticationFailure;
}
