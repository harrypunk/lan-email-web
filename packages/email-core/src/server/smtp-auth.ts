import type {
	AuthenticationError,
	ServerAuthenticationInput,
} from "@email-core/server/authentication";
import {
	DEFAULT_AUTHENTICATION_TIMEOUT_MS,
	isValidServerAuthentication,
	rejectAuthentication,
} from "@email-core/server/authentication";
import { createTransport } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

export type SmtpAuthenticationInput = ServerAuthenticationInput;
export type SmtpAuthenticationError = AuthenticationError;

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
): Promise<void> {
	const timeoutMs = input.timeoutMs ?? DEFAULT_AUTHENTICATION_TIMEOUT_MS;
	return isValidServerAuthentication(input, timeoutMs)
		? verifyTransport(input, timeoutMs, createTransportClient)
		: rejectAuthentication("invalid_config");
}

function verifyTransport(
	input: SmtpAuthenticationInput,
	timeoutMs: number,
	createTransportClient: SmtpTransportFactory,
): Promise<void> {
	const options = toSmtpTransportOptions(input, timeoutMs);
	return Promise.resolve()
		.then(() => createTransportClient(options))
		.then((transport) =>
			Promise.resolve()
				.then(() => transport.verify())
				.then(() => undefined)
				.finally(() => transport.close()),
		)
		.catch(() => rejectAuthentication("authentication_failed"));
}

export function toSmtpTransportOptions(
	input: SmtpAuthenticationInput,
	timeoutMs: number,
): SMTPTransport.Options {
	return {
		host: input.host,
		port: input.port,
		secure: input.secure,
		requireTLS: true,
		auth: { user: input.username, pass: input.password },
		tls: { rejectUnauthorized: true },
		logger: false,
		disableFileAccess: true,
		disableUrlAccess: true,
		connectionTimeout: timeoutMs,
		greetingTimeout: timeoutMs,
		socketTimeout: timeoutMs,
	};
}
