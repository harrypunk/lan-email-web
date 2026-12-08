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
import { createTransport } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

export type SmtpAuthenticationInput = ServerAuthenticationInput;
export type SmtpAuthenticationError = AuthenticationError;
export type SmtpAuthenticationResult = Result<null, SmtpAuthenticationError>;

const authenticationFailure: SmtpAuthenticationError = {
	code: "authentication_failed",
};

export interface SmtpVerificationTransport {
	verify(): Promise<unknown>;
	close(): void;
}

export type SmtpTransportFactory = (
	options: SMTPTransport.Options,
) => SmtpVerificationTransport;

/** Verify SMTP connection and credentials, then close the transport. */
export function verifySmtpAuthentication(
	input: SmtpAuthenticationInput,
	createTransportClient: SmtpTransportFactory = (options) =>
		createTransport(options),
): Promise<SmtpAuthenticationResult> {
	return andThen(toTransportOptions(input), (options) =>
		andThen(
			createTransportResult(options, createTransportClient),
			verifyTransport,
		),
	);
}

function toTransportOptions(
	input: SmtpAuthenticationInput,
): Result<SMTPTransport.Options, SmtpAuthenticationError> {
	const timeoutMs = input.timeoutMs ?? DEFAULT_AUTHENTICATION_TIMEOUT_MS;
	return isValidServerAuthentication(input, timeoutMs)
		? ok({
				host: input.host,
				port: input.port,
				secure: input.secure,
				requireTLS: true,
				auth: { user: input.username, pass: input.password },
				tls: { rejectUnauthorized: true },
				logger: false,
				connectionTimeout: timeoutMs,
				greetingTimeout: timeoutMs,
				socketTimeout: timeoutMs,
			})
		: err({ code: "invalid_config" });
}

function createTransportResult(
	options: SMTPTransport.Options,
	createTransportClient: SmtpTransportFactory,
): Promise<Result<SmtpVerificationTransport, SmtpAuthenticationError>> {
	return fromPromise(
		() => createTransportClient(options),
		() => authenticationFailure,
	);
}

function verifyTransport(
	transport: SmtpVerificationTransport,
): Promise<SmtpAuthenticationResult> {
	return andThen(
		fromPromise(
			() => transport.verify(),
			() => authenticationFailure,
		),
		() => ok(null),
	).finally(() => transport.close());
}
