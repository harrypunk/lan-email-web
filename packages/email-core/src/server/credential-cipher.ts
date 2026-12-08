import { hasNonBlankText } from "@email-core/server/validation";

const KEY_BYTES = 32;
const IV_BYTES = 12;
const ENVELOPE_VERSION = 1;
const ALGORITHM = "A256GCM";

export interface EncryptedCredential {
	version: typeof ENVELOPE_VERSION;
	algorithm: typeof ALGORITHM;
	iv: string;
	ciphertext: string;
}

export interface CredentialInput {
	accountId: string;
	value: string;
}

export enum CredentialCipherErrorCode {
	InvalidInput = 1,
	InvalidEnvelope = 2,
	EncryptionFailed = 3,
	DecryptionFailed = 4,
}

export class CredentialCipherError extends Error {
	constructor(readonly code: CredentialCipherErrorCode) {
		super();
		this.name = "CredentialCipherError";
	}
}

export function encryptCredential(
	input: CredentialInput,
	encodedKey: string,
): Promise<EncryptedCredential> {
	return isValidCredentialInput(input, encodedKey)
		? Promise.resolve()
				.then(() => importKey(encodedKey))
				.then((key) => encryptWithKey(input, key))
				.catch(() => rejectCipher(CredentialCipherErrorCode.EncryptionFailed))
		: rejectCipher(CredentialCipherErrorCode.InvalidInput);
}

export function decryptCredential(
	envelope: EncryptedCredential,
	accountId: string,
	encodedKey: string,
): Promise<string> {
	const input = { envelope, accountId, encodedKey };
	const validationError = findDecryptionError(input);
	return validationError === null
		? Promise.resolve()
				.then(() => importKey(encodedKey))
				.then((key) => decryptWithKey(envelope, accountId, key))
				.catch(() => rejectCipher(CredentialCipherErrorCode.DecryptionFailed))
		: rejectCipher(validationError);
}

async function importKey(encodedKey: string): Promise<CryptoKey> {
	return crypto.subtle.importKey(
		"raw",
		Buffer.from(encodedKey, "base64"),
		"AES-GCM",
		false,
		["encrypt", "decrypt"],
	);
}

async function encryptWithKey(
	input: CredentialInput,
	key: CryptoKey,
): Promise<EncryptedCredential> {
	const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
	const ciphertext = await crypto.subtle.encrypt(
		{ name: "AES-GCM", iv, additionalData: accountContext(input.accountId) },
		key,
		new TextEncoder().encode(input.value),
	);
	return {
		version: ENVELOPE_VERSION,
		algorithm: ALGORITHM,
		iv: Buffer.from(iv).toString("base64"),
		ciphertext: Buffer.from(ciphertext).toString("base64"),
	};
}

async function decryptWithKey(
	envelope: EncryptedCredential,
	accountId: string,
	key: CryptoKey,
): Promise<string> {
	const plaintext = await crypto.subtle.decrypt(
		{
			name: "AES-GCM",
			iv: Buffer.from(envelope.iv, "base64"),
			additionalData: accountContext(accountId),
		},
		key,
		Buffer.from(envelope.ciphertext, "base64"),
	);
	return new TextDecoder().decode(plaintext);
}

function accountContext(accountId: string): ArrayBuffer {
	const bytes = new TextEncoder().encode(`lan-mail:credential:${accountId}`);
	const buffer = new ArrayBuffer(bytes.byteLength);
	new Uint8Array(buffer).set(bytes);
	return buffer;
}

function isValidCredentialInput(
	input: CredentialInput,
	encodedKey: string,
): boolean {
	return (
		hasNonBlankText(input.accountId) &&
		input.value.length > 0 &&
		isValidKey(encodedKey)
	);
}

function isValidKey(encodedKey: string): boolean {
	return (
		/^[A-Za-z0-9+/]+={0,2}$/.test(encodedKey) &&
		Buffer.from(encodedKey, "base64").length === KEY_BYTES
	);
}

export function isValidCredentialEnvelope(
	envelope: EncryptedCredential,
): boolean {
	return (
		envelope.version === ENVELOPE_VERSION &&
		envelope.algorithm === ALGORITHM &&
		envelope.iv.length > 0 &&
		envelope.ciphertext.length > 0
	);
}

interface DecryptionInput {
	envelope: EncryptedCredential;
	accountId: string;
	encodedKey: string;
}

type DecryptionChecker = (
	input: DecryptionInput,
) => CredentialCipherErrorCode | null;

const checkEnvelope: DecryptionChecker = ({ envelope }) =>
	isValidCredentialEnvelope(envelope)
		? null
		: CredentialCipherErrorCode.InvalidEnvelope;
const checkAccount: DecryptionChecker = ({ accountId }) =>
	hasNonBlankText(accountId) ? null : CredentialCipherErrorCode.InvalidInput;
const checkKey: DecryptionChecker = ({ encodedKey }) =>
	isValidKey(encodedKey) ? null : CredentialCipherErrorCode.InvalidInput;

const decryptionCheckers: readonly DecryptionChecker[] = [
	checkEnvelope,
	checkAccount,
	checkKey,
];

function findDecryptionError(
	input: DecryptionInput,
): CredentialCipherErrorCode | null {
	return (
		decryptionCheckers
			.map((check) => check(input))
			.find((code) => code !== null) ?? null
	);
}

function rejectCipher(code: CredentialCipherErrorCode): Promise<never> {
	return Promise.reject(new CredentialCipherError(code));
}
