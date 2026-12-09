import type { MailFolder } from "@lan-mail/email-core";
import type { SessionReader } from "@lan-mail/email-core/server";
import { currentSession } from "@lan-mail/email-core/server";
import { withHttpErrorBoundary } from "#/server/http-error-boundary";

export interface MailHandlerService {
	listFolders(
		accountId: string,
		userId: string,
	): Promise<readonly MailFolder[]>;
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
				return Response.json(
					{ folders },
					{ headers: { "cache-control": "no-store" } },
				);
			});
		},
	};
}
