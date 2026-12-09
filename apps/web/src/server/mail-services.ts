import { AccountMailService } from "@lan-mail/email-core/server";
import { getSessionService } from "#/server/auth-services";
import { createMailHandlers } from "#/server/mail-handlers";
import { getPersistence } from "#/server/persistence";

let service: AccountMailService | undefined;
let handlers: ReturnType<typeof createMailHandlers> | undefined;

export function getMailHandlers(): ReturnType<typeof createMailHandlers> {
	if (handlers) {
		return handlers;
	}
	handlers = createMailHandlers(getAccountMailService(), getSessionService());
	return handlers;
}

export function getAccountMailService(): AccountMailService {
	if (service) {
		return service;
	}
	const persistence = getPersistence();
	service = new AccountMailService({
		accounts: persistence.accounts,
		connections: persistence.connections,
		credentialKey: Bun.env.LAN_MAIL_CREDENTIAL_KEY ?? "",
	});
	return service;
}
