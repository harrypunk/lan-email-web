/**
 * Real SMTP sending proof. Requires MAIL_TEST_RECIPIENT to be set explicitly.
 * Prints no recipient, credentials, message content, or provider response.
 */
import { sendPlainTextEmail } from "../src/server";

await sendPlainTextEmail(
	{
		host: Bun.env.SMTP_HOST ?? "",
		port: Number(Bun.env.SMTP_PORT ?? "465"),
		secure: Bun.env.SMTP_SECURE !== "false",
		username: Bun.env.MAIL_USERNAME ?? "",
		password: Bun.env.MAIL_PASSWORD ?? "",
	},
	{
		from: Bun.env.MAIL_TEST_SENDER ?? Bun.env.MAIL_USERNAME ?? "",
		to: [Bun.env.MAIL_TEST_RECIPIENT ?? ""],
		subject: "LAN Mail live proof",
		text: "This is an automated plain-text interoperability proof from LAN Mail.",
	},
);
console.log("SMTP send: OK");
