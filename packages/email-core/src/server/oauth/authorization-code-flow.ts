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
import type {
	OAuthTransaction,
	OAuthTransactionStore,
} from "@email-core/server/oauth/transactions";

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
		const transactionTtlMs =
			options.transactionTtlMs ?? DEFAULT_TRANSACTION_TTL_MS;
		assertPositiveDuration(transactionTtlMs, "OAuth transaction TTL");

		this.provider = options.provider;
		this.transactions = options.transactions;
		this.security = options.security ?? new WebCryptoOAuthSecurity();
		this.clock = options.clock ?? new SystemClock();
		this.transactionTtlMs = transactionTtlMs;
	}

	async start(
		input: StartAuthorizationInput,
	): Promise<StartAuthorizationResult> {
		requireLocalUserId(input.userId, "start");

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
		const transaction = await this.consumeCallback(input);
		if (input.error) {
			throw new OAuthAuthorizationError(this.provider.id, input.error);
		}

		return this.exchangeCode(
			requireAuthorizationCode(input),
			transaction,
			input.state,
			input.signal,
		);
	}

	private async consumeCallback(
		input: CompleteAuthorizationInput,
	): Promise<OAuthTransaction> {
		requireLocalUserId(input.expectedUserId, "complete");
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
		return transaction;
	}

	private async exchangeCode(
		code: string,
		transaction: OAuthTransaction,
		state: string,
		signal?: AbortSignal,
	): Promise<CompleteAuthorizationResult> {
		const tokens = await this.provider.exchangeAuthorizationCode({
			code,
			codeVerifier: transaction.codeVerifier,
			state,
			signal,
		});

		return {
			userId: transaction.userId,
			provider: transaction.provider,
			tokens,
		};
	}
}

function requireLocalUserId(
	userId: string,
	operation: "start" | "complete",
): void {
	if (!userId.trim()) {
		throw new Error(`A local user ID is required to ${operation} OAuth.`);
	}
}

function requireAuthorizationCode(input: CompleteAuthorizationInput): string {
	if (!input.code) {
		throw new OAuthTransactionError();
	}
	return input.code;
}

function assertPositiveDuration(value: number, name: string): void {
	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(`${name} must be a positive duration.`);
	}
}
