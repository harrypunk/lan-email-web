import type { MailProviderId } from "@email-core/accounts";
import type { Clock } from "@email-core/server/clock";
import { SystemClock } from "@email-core/server/clock";
import type {
	OAuthAuthorizationUrlInput,
	OAuthProvider,
	OAuthTokenSet,
} from "@email-core/server/oauth/contracts";
import {
	OAuthAuthorizationError,
	OAuthTransactionError,
} from "@email-core/server/oauth/errors";
import type { OAuthSecurity } from "@email-core/server/oauth/security";
import { WebCryptoOAuthSecurity } from "@email-core/server/oauth/security";
import type { OAuthTransactionStore } from "@email-core/server/oauth/transactions";

const DEFAULT_TRANSACTION_TTL_MS = 10 * 60 * 1000;

export interface AuthorizationCodeFlowOptions {
	provider: OAuthProvider;
	transactions: OAuthTransactionStore;
	security?: OAuthSecurity;
	clock?: Clock;
	transactionTtlMs?: number;
}

export interface StartAuthorizationInput {
	userId: string;
}

export interface StartAuthorizationResult {
	authorizationUrl: string;
	expiresAt: Date;
}

export type CompleteAuthorizationInput = {
	expectedUserId: string;
	state: string;
	signal?: AbortSignal;
} & ({ code: string; error?: never } | { code?: never; error: string });

/** Tokens stay inside the server application until a later token vault persists them. */
export interface CompleteAuthorizationResult {
	userId: string;
	provider: MailProviderId;
	tokens: OAuthTokenSet;
}

/** Provider-neutral orchestration; Microsoft behavior remains in its adapter. */
export class AuthorizationCodeFlow {
	private readonly provider: OAuthProvider;
	private readonly transactions: OAuthTransactionStore;
	private readonly security: OAuthSecurity;
	private readonly clock: Clock;
	private readonly transactionTtlMs: number;

	constructor(options: AuthorizationCodeFlowOptions) {
		if (
			options.transactionTtlMs !== undefined &&
			(!Number.isFinite(options.transactionTtlMs) ||
				options.transactionTtlMs <= 0)
		) {
			throw new Error("OAuth transaction TTL must be a positive duration.");
		}

		this.provider = options.provider;
		this.transactions = options.transactions;
		this.security = options.security ?? new WebCryptoOAuthSecurity();
		this.clock = options.clock ?? new SystemClock();
		this.transactionTtlMs =
			options.transactionTtlMs ?? DEFAULT_TRANSACTION_TTL_MS;
	}

	async start(
		input: StartAuthorizationInput,
	): Promise<StartAuthorizationResult> {
		if (!input.userId.trim()) {
			throw new Error("A local user ID is required to start OAuth.");
		}

		const state = this.security.createState();
		const codeVerifier = this.security.createCodeVerifier();
		const codeChallenge = await this.security.createCodeChallenge(codeVerifier);
		const stateHash = await this.security.hashState(state);
		const expiresAt = new Date(
			this.clock.now().getTime() + this.transactionTtlMs,
		);
		const authorizationUrl = this.provider.createAuthorizationUrl({
			state,
			codeChallenge,
		} satisfies OAuthAuthorizationUrlInput);

		await this.transactions.save({
			userId: input.userId,
			provider: this.provider.id,
			stateHash,
			codeVerifier,
			expiresAt,
		});

		return { authorizationUrl, expiresAt };
	}

	async complete(
		input: CompleteAuthorizationInput,
	): Promise<CompleteAuthorizationResult> {
		if (!input.expectedUserId.trim()) {
			throw new Error("A local user ID is required to complete OAuth.");
		}
		if (!input.state) {
			throw new OAuthTransactionError();
		}

		const stateHash = await this.security.hashState(input.state);
		const transaction = await this.transactions.consume({
			provider: this.provider.id,
			stateHash,
			now: this.clock.now(),
		});
		if (!transaction || transaction.userId !== input.expectedUserId) {
			throw new OAuthTransactionError();
		}

		if ("error" in input && input.error) {
			throw new OAuthAuthorizationError(this.provider.id, input.error);
		}
		if (!("code" in input) || !input.code) {
			throw new OAuthTransactionError();
		}

		const tokens = await this.provider.exchangeAuthorizationCode({
			code: input.code,
			codeVerifier: transaction.codeVerifier,
			signal: input.signal,
		});

		return {
			userId: transaction.userId,
			provider: transaction.provider,
			tokens,
		};
	}
}
