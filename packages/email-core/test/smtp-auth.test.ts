import { describe, expect, test } from "bun:test";
import { verifySmtpAuthentication } from "@email-core/server";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

const validInput = {
	host: "smtp.example.test",
	port: 465,
	secure: true,
	username: "user@example.test",
	password: "secret-password",
} as const;

describe("verifySmtpAuthentication", () => {
	test("verifies password auth with TLS checks and closes the transport", async () => {
		let options: SMTPTransport.Options | undefined;
		let closed = false;

		const result = await verifySmtpAuthentication(validInput, (received) => {
			options = received;
			return {
				verify: async () => {},
				close: () => {
					closed = true;
				},
			};
		});

		expect(result).toEqual({ ok: true, value: null });
		expect(options).toMatchObject({
			host: validInput.host,
			port: validInput.port,
			secure: true,
			requireTLS: true,
			auth: { user: validInput.username, pass: validInput.password },
			tls: { rejectUnauthorized: true },
			logger: false,
			connectionTimeout: 15_000,
			greetingTimeout: 15_000,
			socketTimeout: 15_000,
		});
		expect(closed).toBe(true);
	});

	test("closes a failed transport without exposing credentials", async () => {
		let closed = false;
		const result = await verifySmtpAuthentication(validInput, () => ({
			verify: () =>
				Promise.reject(new Error(`Provider rejected ${validInput.password}`)),
			close: () => {
				closed = true;
			},
		}));

		expect(result).toEqual({
			ok: false,
			error: { code: "authentication_failed" },
		});
		expect(JSON.stringify(result)).not.toContain(validInput.password);
		expect(closed).toBe(true);
	});

	test("rejects invalid credentials before creating a transport", async () => {
		let factoryCalled = false;
		const result = await verifySmtpAuthentication(
			{ ...validInput, password: "" },
			() => {
				factoryCalled = true;
				return { verify: async () => {}, close: () => {} };
			},
		);

		expect(result).toEqual({
			ok: false,
			error: { code: "invalid_config" },
		});
		expect(factoryCalled).toBe(false);
	});
});
