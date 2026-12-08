import { describe, expect, test } from "bun:test";
import {
	CredentialCipherError,
	CredentialCipherErrorCode,
	decryptCredential,
	encryptCredential,
} from "@email-core/server";

const encodedKey = Buffer.alloc(32, 7).toString("base64");
const input = { accountId: "account-1", value: "secret-password" };

describe("credential cipher", () => {
	test("encrypts and decrypts using an account-bound AES-GCM envelope", async () => {
		const encrypted = await encryptCredential(input, encodedKey);
		expect(encrypted).toMatchObject({ version: 1, algorithm: "A256GCM" });
		expect(encrypted.ciphertext).not.toContain(input.value);
		expect(JSON.stringify(encrypted)).not.toContain(input.value);

		expect(
			await decryptCredential(encrypted, input.accountId, encodedKey),
		).toBe(input.value);
	});

	test("uses a different IV for identical credentials", async () => {
		const first = await encryptCredential(input, encodedKey);
		const second = await encryptCredential(input, encodedKey);

		expect(first.iv).not.toBe(second.iv);
		expect(first.ciphertext).not.toBe(second.ciphertext);
	});

	test("rejects decryption under a different account without leaking the secret", async () => {
		const encrypted = await encryptCredential(input, encodedKey);
		const error: unknown = await decryptCredential(
			encrypted,
			"account-2",
			encodedKey,
		).catch((caught: unknown) => caught);

		expect(error).toBeInstanceOf(CredentialCipherError);
		expect(error).toMatchObject({
			code: CredentialCipherErrorCode.DecryptionFailed,
		});
		expect((error as Error).message).not.toContain(input.value);
	});

	test("rejects invalid key material", async () => {
		const error: unknown = await encryptCredential(input, "short").catch(
			(caught: unknown) => caught,
		);
		expect(error).toMatchObject({
			code: CredentialCipherErrorCode.InvalidInput,
		});
	});
});
