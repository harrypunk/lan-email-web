import { describe, expect, test } from "bun:test";
import type { PlainTextMessage } from "@email-core/server";
import {
	MailSendError,
	MailSendErrorCode,
	sendPlainTextEmail,
} from "@email-core/server";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

const authentication = {
	host: "smtp.example.test",
	port: 465,
	secure: true,
	username: "user@example.test",
	password: "secret-password",
} as const;

const message: PlainTextMessage = {
	from: "sender@example.test",
	to: ["recipient@example.test"],
	subject: "LAN Mail proof",
	text: "Plain text only",
};

describe("sendPlainTextEmail", () => {
	test("sends plain text with restricted transport access and cleanup", async () => {
		let options: SMTPTransport.Options | undefined;
		let sent: PlainTextMessage | undefined;
		let closed = false;
		const result = await sendPlainTextEmail(
			authentication,
			message,
			(receivedOptions) => {
				options = receivedOptions;
				return {
					sendMail: async (receivedMessage) => {
						sent = receivedMessage;
					},
					close: () => {
						closed = true;
					},
				};
			},
		);

		expect(result).toBeUndefined();
		expect(sent).toEqual(message);
		expect(options).toMatchObject({
			host: authentication.host,
			requireTLS: true,
			tls: { rejectUnauthorized: true },
			disableFileAccess: true,
			disableUrlAccess: true,
			logger: false,
		});
		expect(closed).toBe(true);
	});

	test("closes failed transports without exposing message contents", async () => {
		let closed = false;
		const error: unknown = await sendPlainTextEmail(
			authentication,
			message,
			() => ({
				sendMail: () => Promise.reject(new Error(message.text)),
				close: () => {
					closed = true;
				},
			}),
		).catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(MailSendError);
		expect(error).toMatchObject({ code: MailSendErrorCode.SendFailed });
		expect((error as Error).message).not.toContain(message.text);
		expect(closed).toBe(true);
	});

	test("rejects an invalid message before creating a transport", async () => {
		let factoryCalled = false;
		const error: unknown = await sendPlainTextEmail(
			authentication,
			{ ...message, to: [] },
			() => {
				factoryCalled = true;
				return { sendMail: async () => {}, close: () => {} };
			},
		).catch((caught: unknown) => caught);

		expect(error).toMatchObject({ code: MailSendErrorCode.InvalidInput });
		expect(factoryCalled).toBe(false);
	});
});
