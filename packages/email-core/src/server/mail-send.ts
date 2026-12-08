import type { ServerAuthenticationInput } from "@email-core/server/authentication";
import {
	DEFAULT_AUTHENTICATION_TIMEOUT_MS,
	isValidServerAuthentication,
} from "@email-core/server/authentication";
import { toSmtpTransportOptions } from "@email-core/server/smtp-auth";
import { hasNonBlankText, isEmailAddress } from "@email-core/server/validation";
import { createTransport } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

export interface PlainTextMessage {
	from: string;
	to: string[];
	subject: string;
	text: string;
}

export type MailComposition = Omit<PlainTextMessage, "from">;

export interface SmtpSendTransport {
	sendMail(message: PlainTextMessage): Promise<unknown>;
	close(): void;
}

export type SmtpSendTransportFactory = (
	options: SMTPTransport.Options,
) => SmtpSendTransport;

export enum MailSendErrorCode {
	InvalidInput = 1,
	SendFailed = 2,
}

export class MailSendError extends Error {
	constructor(readonly code: MailSendErrorCode) {
		super();
		this.name = "MailSendError";
	}
}

/** Send one plain-text message without HTML, attachments, files, or URLs. */
export function sendPlainTextEmail(
	authentication: ServerAuthenticationInput,
	message: PlainTextMessage,
	createTransportClient: SmtpSendTransportFactory = (options) =>
		createTransport(options),
): Promise<void> {
	const timeoutMs =
		authentication.timeoutMs ?? DEFAULT_AUTHENTICATION_TIMEOUT_MS;
	return isValidServerAuthentication(authentication, timeoutMs) &&
		isValidMessage(message)
		? sendMessage(authentication, timeoutMs, message, createTransportClient)
		: rejectSend(MailSendErrorCode.InvalidInput);
}

function sendMessage(
	authentication: ServerAuthenticationInput,
	timeoutMs: number,
	message: PlainTextMessage,
	createTransportClient: SmtpSendTransportFactory,
): Promise<void> {
	const options = toSmtpTransportOptions(authentication, timeoutMs);
	return Promise.resolve()
		.then(() => createTransportClient(options))
		.then((transport) =>
			Promise.resolve()
				.then(() => transport.sendMail({ ...message, to: [...message.to] }))
				.then(() => undefined)
				.finally(() => transport.close()),
		)
		.catch(() => rejectSend(MailSendErrorCode.SendFailed));
}

type MessageChecker = (message: PlainTextMessage) => boolean;

const hasValidFrom: MessageChecker = (message) => isEmailAddress(message.from);
const hasValidRecipients: MessageChecker = (message) =>
	message.to.length > 0 && message.to.every(isEmailAddress);
const hasValidSubject: MessageChecker = (message) =>
	!message.subject.includes("\r") && !message.subject.includes("\n");
const hasText: MessageChecker = (message) => hasNonBlankText(message.text);

const messageCheckers: readonly MessageChecker[] = [
	hasValidFrom,
	hasValidRecipients,
	hasValidSubject,
	hasText,
];

function isValidMessage(message: PlainTextMessage): boolean {
	return messageCheckers.every((check) => check(message));
}

function rejectSend(code: MailSendErrorCode): Promise<never> {
	return Promise.reject(new MailSendError(code));
}
