import { describe, expect, test } from "bun:test";
import { createAccount, deleteAccount, readAccounts } from "#/lib/accounts";
import type { FetchImplementation } from "#/lib/http";
import { HttpRequestError } from "#/lib/http";

const account = {
	id: "account-1",
	userId: "user-1",
	email: "person@example.test",
};
const input = {
	email: account.email,
	password: "test-password",
	imapHost: "imap.example.test",
	imapPort: 993,
	imapSecure: true,
	smtpHost: "smtp.example.test",
	smtpPort: 465,
	smtpSecure: true,
	username: account.email,
};

describe("account API client", () => {
	test("reads and validates public account metadata", async () => {
		const requestFetch: FetchImplementation = async () =>
			Response.json({ accounts: [account] });
		expect(await readAccounts(requestFetch)).toEqual([account]);
	});

	test("preserves HTTP failures as typed status errors", async () => {
		const requestFetch: FetchImplementation = async () =>
			new Response(null, { status: 401 });
		const error: unknown = await readAccounts(requestFetch).catch(
			(caught: unknown) => caught,
		);
		expect(error).toBeInstanceOf(HttpRequestError);
		expect(error).toMatchObject({ status: 401 });
	});

	test("rejects malformed account responses", async () => {
		const requestFetch: FetchImplementation = async () =>
			Response.json({ accounts: [{ id: 42 }] });
		await expect(readAccounts(requestFetch)).rejects.toThrow(
			"Invalid account response.",
		);
	});

	test("posts account input and validates the created metadata", async () => {
		let receivedBody = "";
		const requestFetch: FetchImplementation = async (_input, init) => {
			receivedBody = String(init?.body ?? "");
			return Response.json({ account }, { status: 201 });
		};

		expect(await createAccount(input, requestFetch)).toEqual(account);
		expect(JSON.parse(receivedBody)).toEqual(input);
	});

	test("deletes by an encoded account ID", async () => {
		let receivedUrl = "";
		const requestFetch: FetchImplementation = async (input) => {
			receivedUrl = String(input);
			return new Response(null, { status: 204 });
		};

		await deleteAccount("account/with space", requestFetch);
		expect(receivedUrl).toBe("/api/accounts/account%2Fwith%20space");
	});
});
