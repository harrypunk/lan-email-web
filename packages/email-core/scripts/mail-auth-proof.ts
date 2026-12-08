/**
 * Real-server smoke test for the generic IMAP/SMTP authentication adapters.
 *
 * Reads MAIL_USERNAME/MAIL_PASSWORD plus IMAP_HOST/IMAP_PORT/IMAP_SECURE and
 * SMTP_HOST/SMTP_PORT/SMTP_SECURE. Ports default to 993/465 and secure defaults
 * to true; set either *_SECURE value to "false" to require STARTTLS instead.
 * Missing or invalid settings produce an invalid_config result. No credentials,
 * provider responses, or token values are printed or persisted.
 */
import type { Result } from "@email-core/result";
import {
	verifyImapAuthentication,
	verifySmtpAuthentication,
} from "@email-core/server";

const credentials = {
	username: Bun.env.MAIL_USERNAME ?? "",
	password: Bun.env.MAIL_PASSWORD ?? "",
};

const [imap, smtp] = await Promise.all([
	verifyImapAuthentication({
		...credentials,
		host: Bun.env.IMAP_HOST ?? "",
		port: Number(Bun.env.IMAP_PORT ?? "993"),
		secure: Bun.env.IMAP_SECURE !== "false",
	}),
	verifySmtpAuthentication({
		...credentials,
		host: Bun.env.SMTP_HOST ?? "",
		port: Number(Bun.env.SMTP_PORT ?? "465"),
		secure: Bun.env.SMTP_SECURE !== "false",
	}),
]);

report("IMAP", imap);
report("SMTP", smtp);
process.exitCode = imap.ok && smtp.ok ? 0 : 1;

function report(
	protocol: "IMAP" | "SMTP",
	result: Result<null, { readonly code: string }>,
): void {
	const outcome = result.ok ? "OK" : `FAILED (${result.error.code})`;
	console.log(`${protocol}: ${outcome}`);
}
