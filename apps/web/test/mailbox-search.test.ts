import { describe, expect, test } from "bun:test";
import { validateMailboxSearch } from "#/lib/mailbox-search";

describe("mailbox search", () => {
	test("accepts optional account and folder strings", () => {
		expect(
			validateMailboxSearch({ account: "account-1", folder: "INBOX" }),
		).toEqual({
			account: "account-1",
			folder: "INBOX",
		});
		expect(validateMailboxSearch({})).toEqual({});
	});

	test("discards invalid values instead of failing the mailbox route", () => {
		expect(validateMailboxSearch({ account: 42, folder: ["INBOX"] })).toEqual(
			{},
		);
	});

	test("normalizes blank values to absent selection", () => {
		expect(validateMailboxSearch({ account: " ", folder: "" })).toEqual({
			account: undefined,
			folder: undefined,
		});
	});
});
