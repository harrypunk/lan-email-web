/**
 * Real-server smoke test for the generic IMAP/SMTP authentication adapters.
 *
 * Reads MAIL_USERNAME/MAIL_PASSWORD plus IMAP_HOST/IMAP_PORT/IMAP_SECURE and
 * SMTP_HOST/SMTP_PORT/SMTP_SECURE. Ports default to 993/465 and secure defaults
 * to true; "false" selects explicit plaintext without a STARTTLS upgrade. Use
 * plaintext only on a trusted isolated network.
 * Missing or invalid settings reject with invalid_config. No credentials,
 * provider responses, or token values are printed or persisted.
 */
import {
	AuthenticationError,
	verifyImapAuthentication,
	verifySmtpAuthentication,
} from "../src/server";

const credentials = {
	username: Bun.env.MAIL_USERNAME ?? "",
	password: Bun.env.MAIL_PASSWORD ?? "",
};

const results = await Promise.all([
	capture(
		"IMAP",
		verifyImapAuthentication({
			...credentials,
			host: Bun.env.IMAP_HOST ?? "",
			port: Number(Bun.env.IMAP_PORT ?? "993"),
			secure: Bun.env.IMAP_SECURE !== "false",
		}),
	),
	capture(
		"SMTP",
		verifySmtpAuthentication({
			...credentials,
			host: Bun.env.SMTP_HOST ?? "",
			port: Number(Bun.env.SMTP_PORT ?? "465"),
			secure: Bun.env.SMTP_SECURE !== "false",
		}),
	),
]);

results.forEach((result) => {
	console.log(`${result.protocol}: ${result.status}`);
});
process.exitCode = results.every((result) => result.status === "OK") ? 0 : 1;

function capture(protocol: "IMAP" | "SMTP", verification: Promise<void>) {
	return verification.then(
		() => ({ protocol, status: "OK" }),
		(error: unknown) => ({
			protocol,
			status:
				error instanceof AuthenticationError
					? error.code
					: "authentication_failed",
		}),
	);
}
