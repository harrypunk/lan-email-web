import { describe, expect, test } from "bun:test";
import type { LoginTransaction } from "@email-core/server";
import { InMemoryLoginTransactionStore } from "@email-core/server";

const transaction: LoginTransaction = {
	state: "raw-state",
	nonce: "nonce",
	codeVerifier: "verifier",
	expiresAt: new Date("2026-12-08T12:10:00.000Z"),
};

describe("InMemoryLoginTransactionStore", () => {
	test("consumes a state-bound transaction once without retaining raw state", async () => {
		const store = new InMemoryLoginTransactionStore(
			() => new Date("2026-12-08T12:00:00.000Z"),
		);
		await store.save(transaction);

		expect(await store.consume("wrong-state")).toBeNull();
		const consumed = await store.consume(transaction.state);
		expect(consumed).toEqual({
			nonce: transaction.nonce,
			codeVerifier: transaction.codeVerifier,
			expiresAt: transaction.expiresAt,
		});
		expect(Object.keys(consumed ?? {})).not.toContain("state");
		expect(await store.consume(transaction.state)).toBeNull();
	});

	test("expires a transaction at its deadline", async () => {
		let now = new Date("2026-12-08T12:00:00.000Z");
		const store = new InMemoryLoginTransactionStore(() => now);
		await store.save(transaction);
		now = transaction.expiresAt;

		expect(await store.consume(transaction.state)).toBeNull();
		expect(await store.consume(transaction.state)).toBeNull();
	});
});
