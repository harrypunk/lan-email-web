import type {
	MailComposition,
	MailFolder,
	MailMessageDetail,
	MailMessagePage,
	MailMessageQuery,
} from "@lan-mail/email-core";
import { queryOptions } from "@tanstack/react-query";
import * as v from "valibot";
import type { FetchImplementation } from "./http";
import { HttpRequestError } from "./http";
import { parseWith } from "./validation";

const folderSchema = v.object({
	path: v.string(),
	name: v.string(),
	delimiter: v.string(),
	subscribed: v.boolean(),
	specialUse: v.optional(v.string()),
});
const addressSchema = v.object({
	name: v.optional(v.string()),
	address: v.optional(v.string()),
});
const summarySchema = v.object({
	uid: v.number(),
	subject: v.string(),
	from: v.array(addressSchema),
	receivedAt: v.nullable(v.string()),
	flags: v.array(v.string()),
	size: v.number(),
});
const pageSchema = v.object({
	folder: v.string(),
	total: v.number(),
	offset: v.number(),
	limit: v.number(),
	hasMore: v.boolean(),
	messages: v.array(summarySchema),
});
const detailSchema = v.object({
	...summarySchema.entries,
	text: v.string(),
	html: v.nullable(v.string()),
});
const foldersResponseSchema = v.object({ folders: v.array(folderSchema) });

export function foldersQueryOptions(accountId: string) {
	return queryOptions({
		queryKey: ["mailbox", accountId, "folders"] as const,
		queryFn: () => readFolders(accountId),
		retry: false,
	});
}

export function messagesQueryOptions(
	accountId: string,
	query: MailMessageQuery,
) {
	return queryOptions({
		queryKey: ["mailbox", accountId, "messages", query] as const,
		queryFn: () => readMessages(accountId, query),
		retry: false,
	});
}

export function messageQueryOptions(
	accountId: string,
	uid: number,
	folder: string,
) {
	return queryOptions({
		queryKey: ["mailbox", accountId, "message", uid, folder] as const,
		queryFn: () => readMessage(accountId, uid, folder),
		retry: false,
	});
}

export async function readFolders(
	accountId: string,
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<readonly MailFolder[]> {
	const response = await requestFetch(`${accountPath(accountId)}/folders`, {
		headers: { accept: "application/json" },
		credentials: "same-origin",
		cache: "no-store",
	});
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}
	const body: unknown = await response.json();
	return parseWith(foldersResponseSchema, body, "Invalid folder response.")
		.folders;
}

export async function readMessages(
	accountId: string,
	query: MailMessageQuery,
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<MailMessagePage> {
	const parameters = new URLSearchParams({ folder: query.folder });
	if (query.offset !== undefined) {
		parameters.set("offset", String(query.offset));
	}
	if (query.limit !== undefined) {
		parameters.set("limit", String(query.limit));
	}
	const response = await requestFetch(
		`${accountPath(accountId)}/messages?${parameters}`,
		{
			headers: { accept: "application/json" },
			credentials: "same-origin",
			cache: "no-store",
		},
	);
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}
	const body: unknown = await response.json();
	return parseWith(pageSchema, body, "Invalid message-page response.");
}

export async function readMessage(
	accountId: string,
	uid: number,
	folder: string,
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<MailMessageDetail | null> {
	const parameters = new URLSearchParams({ folder });
	const response = await requestFetch(
		`${accountPath(accountId)}/messages/${uid}?${parameters}`,
		{
			headers: { accept: "application/json" },
			credentials: "same-origin",
			cache: "no-store",
		},
	);
	if (response.status === 404) {
		return null;
	}
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}
	const body: unknown = await response.json();
	return parseWith(detailSchema, body, "Invalid message response.");
}

export async function sendMessage(
	accountId: string,
	input: MailComposition,
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<void> {
	const response = await requestFetch(`${accountPath(accountId)}/messages`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		credentials: "same-origin",
		body: JSON.stringify(input),
	});
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}
}

export async function verifyImap(
	accountId: string,
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<void> {
	const response = await requestFetch(`${accountPath(accountId)}/verify`, {
		method: "POST",
		credentials: "same-origin",
	});
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}
}

function accountPath(accountId: string): string {
	return `/api/accounts/${encodeURIComponent(accountId)}`;
}
