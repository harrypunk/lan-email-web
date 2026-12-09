import type {
	MailFolder,
	MailMessageDetail,
	MailMessagePage,
} from "@lan-mail/email-core";
import type {
	ImapMessagePageQuery,
	ImapReadQuery,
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
}

export function createMailHandlers(
	service: MailHandlerService,
	sessions: SessionReader,
) {
	return {
		listFolders(request: Request, accountId: string): Promise<Response> {
			return withHttpErrorBoundary(async () => {
				const session = await currentSession(request, sessions);
				if (session === null) {
					return new Response(null, { status: 401 });
				}
				const folders = await service.listFolders(accountId, session.userId);
				return noStoreJson({ folders });
			});
		},

		listMessages(request: Request, accountId: string): Promise<Response> {
			return withHttpErrorBoundary(async () => {
				const session = await currentSession(request, sessions);
				if (session === null) {
					return new Response(null, { status: 401 });
				}
				const query = readPageQuery(request);
				if (query === null) {
					return new Response(null, { status: 400 });
				}
				const page = await service.listMessages(
					accountId,
					session.userId,
					query,
				);
				return noStoreJson(page);
			});
		},

		readMessage(
			request: Request,
			accountId: string,
			uid: string,
		): Promise<Response> {
			return withHttpErrorBoundary(async () => {
				const session = await currentSession(request, sessions);
				if (session === null) {
					return new Response(null, { status: 401 });
				}
				const folder = readFolder(request);
				if (folder === null) {
					return new Response(null, { status: 400 });
				}
				const message = await service.readMessage(accountId, session.userId, {
					folder,
					uid: Number(uid),
				});
				return message === null
					? new Response(null, { status: 404 })
					: noStoreJson(message);
			});
		},
	};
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

function noStoreJson(value: unknown): Response {
	return Response.json(value, { headers: { "cache-control": "no-store" } });
}
