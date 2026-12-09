import type { MailFolder, MailMessagePage } from "@lan-mail/email-core";
import type {
	ImapMessagePageQuery,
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
	};
}

function readPageQuery(request: Request): ImapMessagePageQuery | null {
	const parameters = new URL(request.url).searchParams;
	const folder = parameters.get("folder");
	if (folder === null) {
		return null;
	}
	return {
		folder,
		offset: numberParameter(parameters.get("offset")),
		limit: numberParameter(parameters.get("limit")),
	};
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
