import type { ImapFlowOptions, ListResponse } from "imapflow";
import { ImapFlow } from "imapflow";
import type { MailFolder } from "../folders";
import type { ServerAuthenticationInput } from "./authentication";
import {
	DEFAULT_AUTHENTICATION_TIMEOUT_MS,
	isValidServerAuthentication,
	rejectAuthentication,
} from "./authentication";
import type { ImapVerificationClient } from "./imap-auth";
import { closeImapAfterFailure, toImapClientOptions } from "./imap-auth";

export type ImapFolderInput = ServerAuthenticationInput;

export interface ImapFolderClient extends ImapVerificationClient {
	readonly mailboxList?: ListResponse[];
}

export type ImapFolderClientFactory = (
	options: ImapFlowOptions,
) => ImapFolderClient;

/** List folders using ImapFlow's verify-only connection, which logs out on success. */
export function listImapFolders(
	input: ImapFolderInput,
	createClient: ImapFolderClientFactory = (options) => new ImapFlow(options),
): Promise<readonly MailFolder[]> {
	const timeoutMs = input.timeoutMs ?? DEFAULT_AUTHENTICATION_TIMEOUT_MS;
	return isValidServerAuthentication(input, timeoutMs)
		? readFolders(input, timeoutMs, createClient).catch(() =>
				rejectAuthentication("authentication_failed"),
			)
		: rejectAuthentication("invalid_config");
}

async function readFolders(
	input: ImapFolderInput,
	timeoutMs: number,
	createClient: ImapFolderClientFactory,
): Promise<readonly MailFolder[]> {
	const client = createClient(
		toImapClientOptions(input, timeoutMs, { includeMailboxes: true }),
	);
	return client
		.connect()
		.then(() => (client.mailboxList ?? []).map(toMailFolder))
		.catch(() => closeImapAfterFailure(client));
}

function toMailFolder(folder: ListResponse): MailFolder {
	return {
		path: folder.path,
		name: folder.name,
		delimiter: folder.delimiter,
		subscribed: folder.subscribed,
		specialUse: folder.specialUse,
	};
}
