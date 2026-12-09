import type { MailAccount } from "@lan-mail/email-core";
import type { SessionReader } from "@lan-mail/email-core/server";
import { noStoreEmpty, noStoreJson } from "./http-response";
import { withSession } from "./session-boundary";

export interface AccountHandlerRepository {
	listForUser(userId: string): Promise<readonly MailAccount[]>;
	deleteOwned(accountId: string, userId: string): Promise<void>;
}

export function createAccountHandlers(
	accounts: AccountHandlerRepository,
	sessions: SessionReader,
) {
	return {
		listAccounts(request: Request): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				const accountsForUser = await accounts.listForUser(userId);
				return noStoreJson({ accounts: accountsForUser });
			});
		},

		deleteAccount(request: Request, accountId: string): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				await accounts.deleteOwned(accountId, userId);
				return noStoreEmpty(204);
			});
		},
	};
}
