import { describe, expect, test } from "bun:test";
import type { FetchImplementation } from "#/lib/http";
import { HttpRequestError } from "#/lib/http";
import { readSession } from "#/lib/session";

const user = {
	id: "user-1",
	email: "user@example.test",
	displayName: "Local User",
};

describe("session client", () => {
	test("returns public user metadata for an active session", async () => {
		const requestFetch: FetchImplementation = async () =>
			Response.json({ user });
		expect(await readSession(requestFetch)).toEqual(user);
	});

	test("maps 401 to a signed-out state", async () => {
		const requestFetch: FetchImplementation = async () =>
			new Response(null, { status: 401 });
		expect(await readSession(requestFetch)).toBeNull();
	});

	test("preserves unexpected HTTP failures as typed status errors", async () => {
		const requestFetch: FetchImplementation = async () =>
			new Response(null, { status: 500 });
		const error: unknown = await readSession(requestFetch).catch(
			(caught: unknown) => caught,
		);

		expect(error).toBeInstanceOf(HttpRequestError);
		expect(error).toMatchObject({ status: 500 });
	});

	test("rejects malformed successful payloads", async () => {
		const requestFetch: FetchImplementation = async () =>
			Response.json({ user: { id: 42 } });
		await expect(readSession(requestFetch)).rejects.toThrow(
			"Invalid session response.",
		);
	});
});
