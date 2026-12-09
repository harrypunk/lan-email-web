import { describe, expect, test } from "bun:test";
import type { ImapFlowOptions } from "imapflow";
import { AuthenticationError, verifyImapAuthentication } from "../src/server";

const validInput = {
	host: "imap.example.test",
	port: 993,
	secure: true,
	username: "user@example.test",
	password: "secret-password",
} as const;

describe("verifyImapAuthentication", () => {
	test("uses verify-only IMAP with password auth and mandatory TLS checks", async () => {
		let options: ImapFlowOptions | undefined;
		let closed = false;

		const result = await verifyImapAuthentication(
			validInput,
			(receivedOptions) => {
				options = receivedOptions;
				return {
					connect: async () => {},
					close: () => {
						closed = true;
					},
				};
			},
		);

		expect(result).toBeUndefined();
		expect(options).toMatchObject({
			host: validInput.host,
			port: validInput.port,
			secure: true,
			doSTARTTLS: false,
			auth: { user: validInput.username, pass: validInput.password },
			tls: { rejectUnauthorized: true },
			verifyOnly: true,
			disableAutoIdle: true,
			logger: false,
			connectionTimeout: 15_000,
			greetingTimeout: 15_000,
			socketTimeout: 15_000,
		});
		expect(closed).toBe(false);
	});

	test("uses plaintext without STARTTLS when implicit TLS is disabled", async () => {
		let options: ImapFlowOptions | undefined;
		await verifyImapAuthentication(
			{ ...validInput, port: 143, secure: false },
			(received) => {
				options = received;
				return { connect: async () => {}, close: () => {} };
			},
		);

		expect(options).toMatchObject({
			secure: false,
			doSTARTTLS: false,
			tls: { rejectUnauthorized: true },
		});
	});

	test("closes a failed connection without exposing credentials", async () => {
		let closed = false;
		const error: unknown = await verifyImapAuthentication(validInput, () => ({
			connect: () =>
				Promise.reject(new Error(`Provider rejected ${validInput.password}`)),
			close: () => {
				closed = true;
			},
		})).catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(AuthenticationError);
		expect(error).toMatchObject({ code: "authentication_failed" });
		expect((error as Error).message).not.toContain(validInput.password);
		expect(closed).toBe(true);
	});

	test("rejects invalid credentials before creating a client", async () => {
		let factoryCalled = false;
		const error: unknown = await verifyImapAuthentication(
			{ ...validInput, password: "" },
			() => {
				factoryCalled = true;
				return { connect: async () => {}, close: () => {} };
			},
		).catch((caught: unknown) => caught);

		expect(error).toMatchObject({ code: "invalid_config" });
		expect(factoryCalled).toBe(false);
	});
});
