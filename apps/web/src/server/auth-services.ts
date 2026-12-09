import {
	IdentitySessionService,
	InMemoryLoginTransactionStore,
	OidcIdentityProvider,
	SessionService,
} from "@lan-mail/email-core/server";
import { createAuthHandlers } from "#/server/auth-handlers";
import { getPersistence } from "#/server/persistence";

let handlersPromise: Promise<ReturnType<typeof createAuthHandlers>> | undefined;
let sessionService: SessionService | undefined;

export function getAuthHandlers(): Promise<
	ReturnType<typeof createAuthHandlers>
> {
	if (handlersPromise) {
		return handlersPromise;
	}
	handlersPromise = createHandlers();
	return handlersPromise;
}

export function getSessionService(): SessionService {
	if (sessionService) {
		return sessionService;
	}
	sessionService = new SessionService({
		repository: getPersistence().sessions,
	});
	return sessionService;
}

async function createHandlers() {
	const identityProvider = await OidcIdentityProvider.discover({
		issuer: Bun.env.OIDC_ISSUER ?? "",
		clientId: Bun.env.OIDC_CLIENT_ID ?? "",
		clientSecret: Bun.env.OIDC_CLIENT_SECRET,
		redirectUri: Bun.env.OIDC_REDIRECT_URI ?? "",
	});
	const identitySessions = new IdentitySessionService({
		identityProvider,
		users: getPersistence().users,
		sessions: getSessionService(),
		transactions: new InMemoryLoginTransactionStore(),
	});
	return createAuthHandlers(identitySessions);
}
