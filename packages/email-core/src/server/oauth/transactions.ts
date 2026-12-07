import type { MailProviderId } from "@email-core/accounts";

export interface OAuthTransaction {
	userId: string;
	provider: MailProviderId;
	stateHash: string;
	codeVerifier: string;
	expiresAt: Date;
}

export interface ConsumeOAuthTransactionInput {
	provider: MailProviderId;
	stateHash: string;
	now: Date;
}

/**
 * Implementations must consume atomically so two callbacks cannot use one state.
 * Expired transactions return null and must not remain usable.
 */
export interface OAuthTransactionStore {
	save(transaction: OAuthTransaction): Promise<void>;
	consume(
		input: ConsumeOAuthTransactionInput,
	): Promise<OAuthTransaction | null>;
}

/** Development/test adapter. Use durable shared storage for deployed callbacks. */
export class InMemoryOAuthTransactionStore implements OAuthTransactionStore {
	private readonly transactions = new Map<string, OAuthTransaction>();

	async save(transaction: OAuthTransaction): Promise<void> {
		const key = transactionKey(transaction.provider, transaction.stateHash);
		if (this.transactions.has(key)) {
			throw new Error("An OAuth transaction with this state already exists.");
		}
		this.transactions.set(key, transaction);
	}

	async consume(
		input: ConsumeOAuthTransactionInput,
	): Promise<OAuthTransaction | null> {
		const key = transactionKey(input.provider, input.stateHash);
		const transaction = this.transactions.get(key) ?? null;
		this.transactions.delete(key);

		if (
			!transaction ||
			transaction.expiresAt.getTime() <= input.now.getTime()
		) {
			return null;
		}

		return transaction;
	}
}

function transactionKey(provider: MailProviderId, stateHash: string): string {
	return `${provider}:${stateHash}`;
}
