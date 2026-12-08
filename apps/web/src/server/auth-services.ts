import { Database } from "bun:sqlite";
import {
	IdentitySessionService,
	InMemoryLoginTransactionStore,
	OidcIdentityProvider,
	SessionService,
	SqliteSessionRepository,
	SqliteUserRepository,
} from "@lan-mail/email-core/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { createAuthHandlers } from "#/server/auth-handlers";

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
	const database = drizzle({
		client: new Database(Bun.env.LAN_MAIL_SQLITE_PATH ?? "./lan-mail.db"),
	});
	const users = new SqliteUserRepository(database);
	const sessions = new SessionService({
		repository: new SqliteSessionRepository(database),
	});
	const identitySessions = new IdentitySessionService({
		identityProvider,
		users,
		sessions,
		transactions: new InMemoryLoginTransactionStore(),
	});
	return createAuthHandlers(identitySessions);
}
