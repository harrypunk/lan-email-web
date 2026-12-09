import type {
	MailAccount,
	ProvisionMailAccountInput,
} from "@lan-mail/email-core";
import { queryOptions } from "@tanstack/react-query";
import * as v from "valibot";
import type { FetchImplementation } from "./http";
import { HttpRequestError } from "./http";

export const ACCOUNTS_QUERY_KEY = ["accounts"] as const;

const accountSchema = v.object({
	id: v.string(),
	userId: v.string(),
	email: v.string(),
});
const accountsResponseSchema = v.object({ accounts: v.array(accountSchema) });
const createAccountResponseSchema = v.object({ account: accountSchema });

export function accountsQueryOptions() {
	return queryOptions({
		queryKey: ACCOUNTS_QUERY_KEY,
		queryFn: () => readAccounts(),
		retry: false,
	});
}

export async function readAccounts(
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<readonly MailAccount[]> {
	const response = await requestFetch("/api/accounts", {
		headers: { accept: "application/json" },
		credentials: "same-origin",
		cache: "no-store",
	});
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}
	const body: unknown = await response.json();
	return parse(accountsResponseSchema, body).accounts;
}

export async function createAccount(
	input: ProvisionMailAccountInput,
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<MailAccount> {
	const response = await requestFetch("/api/accounts", {
		method: "POST",
		headers: { "content-type": "application/json", accept: "application/json" },
		credentials: "same-origin",
		body: JSON.stringify(input),
	});
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}
	const body: unknown = await response.json();
	return parse(createAccountResponseSchema, body).account;
}

export async function deleteAccount(
	accountId: string,
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<void> {
	const response = await requestFetch(
		`/api/accounts/${encodeURIComponent(accountId)}`,
		{
			method: "DELETE",
			credentials: "same-origin",
		},
	);
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}
}

function parse<T>(schema: v.GenericSchema<unknown, T>, body: unknown): T {
	const result = v.safeParse(schema, body);
	if (!result.success) {
		throw new Error("Invalid account response.");
	}
	return result.output;
}
