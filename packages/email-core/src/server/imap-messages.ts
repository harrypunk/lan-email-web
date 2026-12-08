import type { MailMessagePage, MailMessageSummary } from "@email-core/messages";
import type { ServerAuthenticationInput } from "@email-core/server/authentication";
import {
	DEFAULT_AUTHENTICATION_TIMEOUT_MS,
	isValidServerAuthentication,
} from "@email-core/server/authentication";
import { toImapClientOptions } from "@email-core/server/imap-auth";
import { hasNonBlankText } from "@email-core/server/validation";
import type {
	FetchMessageObject,
	ImapFlowOptions,
	MailboxObject,
} from "imapflow";
import { ImapFlow } from "imapflow";

export interface ImapMessagePageInput extends ServerAuthenticationInput {
	folder: string;
	offset?: number;
	limit?: number;
}

export type ImapMessagePageQuery = Pick<
	ImapMessagePageInput,
	"folder" | "offset" | "limit"
>;

type ResolvedPageInput = ImapMessagePageInput & {
	offset: number;
	limit: number;
};

export interface ImapMessageClient {
	connect(): Promise<void>;
	mailboxOpen(
		path: string,
		options: { readOnly: true },
	): Promise<MailboxObject>;
	fetchAll(
		range: string,
		query: {
			uid: true;
			flags: true;
			internalDate: true;
			size: true;
			envelope: true;
		},
	): Promise<FetchMessageObject[]>;
	logout(): Promise<void>;
	close(): void;
}

export type ImapMessageClientFactory = (
	options: ImapFlowOptions,
) => ImapMessageClient;

export enum MailReadErrorCode {
	InvalidInput = 1,
	ReadFailed = 2,
	MessageTooLarge = 3,
}

export class MailReadError extends Error {
	constructor(readonly code: MailReadErrorCode) {
		super();
		this.name = "MailReadError";
	}
}

export function listImapMessages(
	input: ImapMessagePageInput,
	createClient: ImapMessageClientFactory = (options) => new ImapFlow(options),
): Promise<MailMessagePage> {
	const resolved = {
		...input,
		offset: input.offset ?? 0,
		limit: input.limit ?? 50,
	};
	const timeoutMs = input.timeoutMs ?? DEFAULT_AUTHENTICATION_TIMEOUT_MS;
	return isValidServerAuthentication(input, timeoutMs) && isValidPage(resolved)
		? readMessages(resolved, timeoutMs, createClient).catch(() =>
				rejectRead(MailReadErrorCode.ReadFailed),
			)
		: rejectRead(MailReadErrorCode.InvalidInput);
}

async function readMessages(
	input: ResolvedPageInput,
	timeoutMs: number,
	createClient: ImapMessageClientFactory,
): Promise<MailMessagePage> {
	const client = createClient(
		toImapClientOptions(input, timeoutMs, { verifyOnly: false }),
	);
	return useClient(client, input).finally(() =>
		client.logout().finally(() => client.close()),
	);
}

async function useClient(
	client: ImapMessageClient,
	input: ResolvedPageInput,
): Promise<MailMessagePage> {
	await client.connect();
	const mailbox = await client.mailboxOpen(input.folder, { readOnly: true });
	return fetchPage(client, input, mailbox.exists);
}

function fetchPage(
	client: ImapMessageClient,
	input: ResolvedPageInput,
	total: number,
): Promise<MailMessagePage> {
	const range = messageRange(total, input.offset, input.limit);
	return range === null
		? Promise.resolve(toPage(input, total, []))
		: client
				.fetchAll(range, {
					uid: true,
					flags: true,
					internalDate: true,
					size: true,
					envelope: true,
				})
				.then((messages) => toPage(input, total, messages));
}

function toPage(
	input: ResolvedPageInput,
	total: number,
	messages: FetchMessageObject[],
): MailMessagePage {
	const summaries = messages
		.sort((left, right) => right.seq - left.seq)
		.map(toMailMessageSummary);
	return {
		folder: input.folder,
		total,
		offset: input.offset,
		limit: input.limit,
		hasMore: input.offset + summaries.length < total,
		messages: summaries,
	};
}

export function toMailMessageSummary(
	message: FetchMessageObject,
): MailMessageSummary {
	return {
		uid: message.uid,
		subject: message.envelope?.subject ?? "",
		from: (message.envelope?.from ?? []).map((address) => ({
			name: address.name,
			address: address.address,
		})),
		receivedAt:
			message.internalDate === undefined
				? null
				: toIsoDate(message.internalDate),
		flags: [...(message.flags ?? new Set<string>())].sort(),
		size: message.size ?? 0,
	};
}

function toIsoDate(value: Date | string): string {
	return new Date(value).toISOString();
}

function messageRange(
	total: number,
	offset: number,
	limit: number,
): string | null {
	const end = total - offset;
	const start = Math.max(1, end - limit + 1);
	return end > 0 && end >= start ? `${start}:${end}` : null;
}

type PageChecker = (input: ResolvedPageInput) => boolean;

const hasFolder: PageChecker = (input) => hasNonBlankText(input.folder);
const hasValidOffset: PageChecker = (input) =>
	Number.isInteger(input.offset) && input.offset >= 0;
const hasValidLimit: PageChecker = (input) =>
	Number.isInteger(input.limit) && input.limit >= 1 && input.limit <= 100;

const pageCheckers: readonly PageChecker[] = [
	hasFolder,
	hasValidOffset,
	hasValidLimit,
];

function isValidPage(input: ResolvedPageInput): boolean {
	return pageCheckers.every((check) => check(input));
}

function rejectRead(code: MailReadErrorCode): Promise<never> {
	return Promise.reject(new MailReadError(code));
}
