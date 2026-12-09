import type {
	MailFolder,
	MailMessageDetail,
	MailMessagePage,
} from "@lan-mail/email-core";
import type {
	ImapMessagePageQuery,
	ImapReadQuery,
	MailComposition,
	SessionReader,
} from "@lan-mail/email-core/server";
import { currentSession } from "@lan-mail/email-core/server";
import { withHttpErrorBoundary } from "./http-error-boundary";

export interface MailHandlerService {
	listFolders(
		accountId: string,
		userId: string,
	): Promise<readonly MailFolder[]>;
	listMessages(
		accountId: string,
		userId: string,
		query: ImapMessagePageQuery,
	): Promise<MailMessagePage>;
	readMessage(
		accountId: string,
		userId: string,
		query: ImapReadQuery,
	): Promise<MailMessageDetail | null>;
	sendMessage(
		accountId: string,
		userId: string,
		composition: MailComposition,
	): Promise<void>;
}

export function createMailHandlers(
	service: MailHandlerService,
	sessions: SessionReader,
) {
	return {
		listFolders(request: Request, accountId: string): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				const folders = await service.listFolders(accountId, userId);
				return noStoreJson({ folders });
			});
		},

		listMessages(request: Request, accountId: string): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				const query = readPageQuery(request);
				if (query === null) {
					return new Response(null, { status: 400 });
				}
				const page = await service.listMessages(accountId, userId, query);
				return noStoreJson(page);
			});
		},

		readMessage(
			request: Request,
			accountId: string,
			uid: string,
		): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				const folder = readFolder(request);
				if (folder === null) {
					return new Response(null, { status: 400 });
				}
				const message = await service.readMessage(accountId, userId, {
					folder,
					uid: Number(uid),
				});
				return message === null
					? new Response(null, { status: 404 })
					: noStoreJson(message);
			});
		},

		sendMessage(request: Request, accountId: string): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				const composition = await readComposition(request);
				if (composition === null) {
					return new Response(null, { status: 400 });
				}
				await service.sendMessage(accountId, userId, composition);
				return new Response(null, {
					status: 204,
					headers: { "cache-control": "no-store" },
				});
			});
		},
	};
}

function withSession(
	request: Request,
	sessions: SessionReader,
	operation: (userId: string) => Promise<Response>,
): Promise<Response> {
	return withHttpErrorBoundary(async () => {
		const session = await currentSession(request, sessions);
		return session === null
			? new Response(null, { status: 401 })
			: operation(session.userId);
	});
}

function readPageQuery(request: Request): ImapMessagePageQuery | null {
	const parameters = new URL(request.url).searchParams;
	const folder = readFolder(request);
	if (folder === null) {
		return null;
	}
	return {
		folder,
		offset: numberParameter(parameters.get("offset")),
		limit: numberParameter(parameters.get("limit")),
	};
}

function readFolder(request: Request): string | null {
	return new URL(request.url).searchParams.get("folder");
}

function numberParameter(value: string | null): number | undefined {
	if (value === null) {
		return undefined;
	}
	return value.trim().length === 0 ? Number.NaN : Number(value);
}

async function readComposition(
	request: Request,
): Promise<MailComposition | null> {
	const value: unknown = await request.json().catch(() => null);
	if (!isComposition(value)) {
		return null;
	}
	return {
		to: [...value.to],
		subject: value.subject,
		text: value.text,
	};
}

function isComposition(value: unknown): value is MailComposition {
	if (typeof value !== "object" || value === null) {
		return false;
	}
	const candidate = value as Record<string, unknown>;
	return (
		Array.isArray(candidate.to) &&
		candidate.to.every((recipient) => typeof recipient === "string") &&
		typeof candidate.subject === "string" &&
		typeof candidate.text === "string"
	);
}

function noStoreJson(value: unknown): Response {
	return Response.json(value, { headers: { "cache-control": "no-store" } });
}
