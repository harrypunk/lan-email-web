import {
	IdentitySessionService,
	InMemoryLoginTransactionStore,
	OidcIdentityProvider,
	SessionService,
} from "@lan-mail/email-core/server";
import { createAuthHandlers } from "#/server/auth-handlers";
import { createAuthPersistence } from "#/server/auth-persistence";

let handlersPromise: Promise<ReturnType<typeof createAuthHandlers>> | undefined;

export function getAuthHandlers(): Promise<
	ReturnType<typeof createAuthHandlers>
> {
	if (handlersPromise) {
		return handlersPromise;
	}
	handlersPromise = createHandlers();
	return handlersPromise;
}

async function createHandlers() {
	const identityProvider = await OidcIdentityProvider.discover({
		issuer: Bun.env.OIDC_ISSUER ?? "",
		clientId: Bun.env.OIDC_CLIENT_ID ?? "",
		clientSecret: Bun.env.OIDC_CLIENT_SECRET,
		redirectUri: Bun.env.OIDC_REDIRECT_URI ?? "",
	});
	const persistence = createAuthPersistence();
	const sessions = new SessionService({ repository: persistence.sessions });
	const identitySessions = new IdentitySessionService({
		identityProvider,
		users: persistence.users,
		sessions,
		transactions: new InMemoryLoginTransactionStore(),
	});
	return createAuthHandlers(identitySessions);
}
