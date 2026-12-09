import type { MailFolder } from "@lan-mail/email-core";
import type { SessionReader } from "@lan-mail/email-core/server";
import {
	AccountOperationError,
	AccountOperationErrorCode,
	currentSession,
} from "@lan-mail/email-core/server";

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
			return currentSession(request, sessions).then((session) =>
				session === null
					? new Response(null, { status: 401 })
					: service
							.listFolders(accountId, session.userId)
							.then((folders) =>
								Response.json(
									{ folders },
									{ headers: { "cache-control": "no-store" } },
								),
							)
							.catch(accountAccessErrorResponse),
			);
		},
	};
}

function accountAccessErrorResponse(error: unknown): Response {
	if (
		error instanceof AccountOperationError &&
		error.code === AccountOperationErrorCode.AccountNotOwned
	) {
		return new Response(null, { status: 404 });
	}
	throw error;
}
