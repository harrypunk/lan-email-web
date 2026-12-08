import type { LoginTransactionStore } from "@email-core/server/login-transaction-store";
import type {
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
	transactions: LoginTransactionStore;
}

export enum IdentitySessionErrorCode {
	InvalidLoginTransaction = 1,
}

export class IdentitySessionError extends Error {
	constructor(readonly code: IdentitySessionErrorCode) {
		super();
		this.name = "IdentitySessionError";
	}
}

export class IdentitySessionService {
	constructor(private readonly options: IdentitySessionServiceOptions) {}

	async beginLogin(): Promise<string> {
		const login = await this.options.identityProvider.beginLogin();
		await this.options.transactions.save(login.transaction);
		return login.authorizationUrl;
	}

	async completeLogin(callbackUrl: string): Promise<AuthenticatedSession> {
		const transaction = await this.consumeTransaction(callbackUrl);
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

	logout(token: string): Promise<void> {
		return this.options.sessions.delete(token);
	}

	private consumeTransaction(callbackUrl: string): Promise<LoginTransaction> {
		const state = new URL(callbackUrl).searchParams.get("state");
		return state === null
			? rejectIdentitySession(IdentitySessionErrorCode.InvalidLoginTransaction)
			: this.options.transactions
					.consume(state)
					.then((pending) =>
						pending === null
							? rejectIdentitySession(
									IdentitySessionErrorCode.InvalidLoginTransaction,
								)
							: { ...pending, state },
					);
	}
}

function rejectIdentitySession(code: IdentitySessionErrorCode): Promise<never> {
	return Promise.reject(new IdentitySessionError(code));
}
