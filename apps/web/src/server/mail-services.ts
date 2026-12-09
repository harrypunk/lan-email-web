import { AccountMailService } from "@lan-mail/email-core/server";
import { getPersistence } from "#/server/persistence";

let service: AccountMailService | undefined;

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
