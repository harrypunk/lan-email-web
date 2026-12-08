import type { LoginTransaction } from "@email-core/server/oidc-identity";

export type PendingLoginTransaction = Omit<LoginTransaction, "state">;

export interface LoginTransactionStore {
	save(transaction: LoginTransaction): Promise<void>;
	consume(state: string): Promise<PendingLoginTransaction | null>;
}

export class InMemoryLoginTransactionStore implements LoginTransactionStore {
	private readonly transactions = new Map<
		string,
		{ transaction: PendingLoginTransaction; expiresAt: Date }
	>();

	constructor(private readonly now: () => Date = () => new Date()) {}

	async save(transaction: LoginTransaction): Promise<void> {
		const stateHash = await hashState(transaction.state);
		this.transactions.set(stateHash, {
			transaction: {
				nonce: transaction.nonce,
				codeVerifier: transaction.codeVerifier,
				expiresAt: transaction.expiresAt,
			},
			expiresAt: transaction.expiresAt,
		});
	}

	async consume(state: string): Promise<PendingLoginTransaction | null> {
		const stateHash = await hashState(state);
		const entry = this.transactions.get(stateHash);
		this.transactions.delete(stateHash);
		return entry === undefined ||
			entry.expiresAt.getTime() <= this.now().getTime()
			? null
			: entry.transaction;
	}
}

async function hashState(state: string): Promise<string> {
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(state),
	);
	return Buffer.from(digest).toString("hex");
}
