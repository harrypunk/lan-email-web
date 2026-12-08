import type { MailMessageDetail } from "@email-core/messages";
import type { ServerAuthenticationInput } from "@email-core/server/authentication";
import {
	DEFAULT_AUTHENTICATION_TIMEOUT_MS,
	isValidServerAuthentication,
} from "@email-core/server/authentication";
import { toImapClientOptions } from "@email-core/server/imap-auth";
import {
	MailReadError,
	MailReadErrorCode,
	toMailMessageSummary,
} from "@email-core/server/imap-messages";
import { hasNonBlankText } from "@email-core/server/validation";
import type {
	FetchMessageObject,
	ImapFlowOptions,
	MailboxObject,
} from "imapflow";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";

const MAX_MESSAGE_SOURCE_BYTES = 1_000_000;

export interface ImapReadInput extends ServerAuthenticationInput {
	folder: string;
	uid: number;
}

export type ImapReadQuery = Pick<ImapReadInput, "folder" | "uid">;

export interface ImapReadClient {
	connect(): Promise<void>;
	mailboxOpen(
		path: string,
		options: { readOnly: true },
	): Promise<MailboxObject>;
	fetchOne(
		uid: string,
		query: {
			uid: true;
			flags: true;
			internalDate: true;
			size: true;
			envelope: true;
			source: { maxLength: number };
		},
		options: { uid: true },
	): Promise<FetchMessageObject | false>;
	logout(): Promise<void>;
	close(): void;
}

export type ImapReadClientFactory = (
	options: ImapFlowOptions,
) => ImapReadClient;

export function readImapMessage(
	input: ImapReadInput,
	createClient: ImapReadClientFactory = (options) => new ImapFlow(options),
): Promise<MailMessageDetail | null> {
	const timeoutMs = input.timeoutMs ?? DEFAULT_AUTHENTICATION_TIMEOUT_MS;
	return isValidServerAuthentication(input, timeoutMs) && isValidRead(input)
		? readMessage(input, timeoutMs, createClient).catch(mapReadError)
		: rejectRead(MailReadErrorCode.InvalidInput);
}

async function readMessage(
	input: ImapReadInput,
	timeoutMs: number,
	createClient: ImapReadClientFactory,
): Promise<MailMessageDetail | null> {
	const client = createClient(
		toImapClientOptions(input, timeoutMs, { verifyOnly: false }),
	);
	return useClient(client, input).finally(() =>
		client.logout().finally(() => client.close()),
	);
}

async function useClient(
	client: ImapReadClient,
	input: ImapReadInput,
): Promise<MailMessageDetail | null> {
	await client.connect();
	await client.mailboxOpen(input.folder, { readOnly: true });
	const message = await client.fetchOne(
		String(input.uid),
		{
			uid: true,
			flags: true,
			internalDate: true,
			size: true,
			envelope: true,
			source: { maxLength: MAX_MESSAGE_SOURCE_BYTES },
		},
		{ uid: true },
	);
	return message === false ? null : parseMessage(message);
}

function parseMessage(message: FetchMessageObject): Promise<MailMessageDetail> {
	const source = message.source;
	return source === undefined
		? rejectRead(MailReadErrorCode.ReadFailed)
		: parseSource(message, source);
}

function parseSource(
	message: FetchMessageObject,
	source: Buffer,
): Promise<MailMessageDetail> {
	return (message.size ?? source.length) > MAX_MESSAGE_SOURCE_BYTES
		? rejectRead(MailReadErrorCode.MessageTooLarge)
		: simpleParser(source, { skipHtmlToText: true }).then((parsed) => ({
				...toMailMessageSummary(message),
				text: parsed.text ?? "",
			}));
}

type ReadInputChecker = (input: ImapReadInput) => boolean;

const hasFolder: ReadInputChecker = (input) => hasNonBlankText(input.folder);
const hasValidUid: ReadInputChecker = (input) =>
	Number.isInteger(input.uid) && input.uid > 0;
const readInputCheckers = [hasFolder, hasValidUid];

function isValidRead(input: ImapReadInput): boolean {
	return readInputCheckers.every((check) => check(input));
}

function mapReadError(error: unknown): Promise<never> {
	return Promise.reject(
		error instanceof MailReadError
			? error
			: new MailReadError(MailReadErrorCode.ReadFailed),
	);
}

function rejectRead(code: MailReadErrorCode): Promise<never> {
	return Promise.reject(new MailReadError(code));
}
