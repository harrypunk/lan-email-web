import type { IdentityProvider } from "@lan-mail/email-core/server";
import {
	AccountMailService,
	AccountProvisioningService,
	IdentitySessionService,
	InMemoryLoginTransactionStore,
	SessionService,
} from "@lan-mail/email-core/server";
import { createAccountHandlers } from "./account-handlers";
import { createAuthHandlers } from "./auth-handlers";
import { createMailHandlers } from "./mail-handlers";
import type { AppEnvironment } from "./persistence";
import { createPersistence } from "./persistence";

export interface Application {
	auth: ReturnType<typeof createAuthHandlers>;
	accounts: ReturnType<typeof createAccountHandlers>;
	mail: ReturnType<typeof createMailHandlers>;
	dispose(): Promise<void>;
}

export function createApplication(
	env: AppEnvironment,
	identityProvider: IdentityProvider,
): Application {
	const persistence = createPersistence(env);
	const sessions = new SessionService({ repository: persistence.sessions });
	const identitySessions = new IdentitySessionService({
		identityProvider,
		users: persistence.users,
		sessions,
		transactions: new InMemoryLoginTransactionStore(),
	});
	const provisioning = new AccountProvisioningService({
		accounts: persistence.accounts,
		credentialKey: env.LAN_MAIL_CREDENTIAL_KEY ?? "",
	});
	const accountMail = new AccountMailService({
		accounts: persistence.accounts,
		connections: persistence.connections,
		credentialKey: env.LAN_MAIL_CREDENTIAL_KEY ?? "",
	});

	return {
		auth: createAuthHandlers(identitySessions, {
			sessions,
			users: persistence.users,
		}),
		accounts: createAccountHandlers(
			persistence.accounts,
			sessions,
			provisioning,
		),
		mail: createMailHandlers(accountMail, sessions),
		dispose: () => persistence.dispose(),
	};
}
