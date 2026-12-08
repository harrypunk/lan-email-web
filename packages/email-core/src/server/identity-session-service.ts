import type {
	IdentityLogin,
	IdentityProvider,
	LoginTransaction,
} from "@email-core/server/oidc-identity";
import type { StoredSession } from "@email-core/server/persistence/session-repository";
import type { UserRepository } from "@email-core/server/persistence/user-repository";
import type { SessionService } from "@email-core/server/session-service";
import type { LocalUser } from "@email-core/users";

export interface AuthenticatedSession {
	user: LocalUser;
	token: string;
	session: StoredSession;
}

export interface IdentitySessionServiceOptions {
	identityProvider: IdentityProvider;
	users: UserRepository;
	sessions: SessionService;
}

export class IdentitySessionService {
	constructor(private readonly options: IdentitySessionServiceOptions) {}

	beginLogin(): Promise<IdentityLogin> {
		return this.options.identityProvider.beginLogin();
	}

	async completeLogin(
		callbackUrl: string,
		transaction: LoginTransaction,
	): Promise<AuthenticatedSession> {
		const claims = await this.options.identityProvider.completeLogin(
			callbackUrl,
			transaction,
		);
		const user = await this.options.users.upsertIdentity({
			identityIssuer: this.options.identityProvider.issuer,
			identitySubject: claims.subject,
			email: claims.email,
			displayName: claims.name,
		});
		const issued = await this.options.sessions.create(user.id);
		return { user, token: issued.token, session: issued.session };
	}
}
