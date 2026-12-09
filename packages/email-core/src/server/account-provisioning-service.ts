import type { MailAccount, ProvisionMailAccountInput } from "../accounts";
import { encryptCredential } from "./credential-cipher";
import type { MailAccountRepository } from "./persistence/mail-accounts";

export type { ProvisionMailAccountInput } from "../accounts";

export interface AccountProvisioningServiceOptions {
	accounts: MailAccountRepository;
	credentialKey: string;
}

export class AccountProvisioningService {
	constructor(private readonly options: AccountProvisioningServiceOptions) {}

	async provision(
		userId: string,
		input: ProvisionMailAccountInput,
	): Promise<MailAccount> {
		const id = crypto.randomUUID();
		const { password, email, ...settings } = input;
		const credential = await encryptCredential(
			{ accountId: id, value: password },
			this.options.credentialKey,
		);
		return this.options.accounts.createWithConnection({
			id,
			userId,
			email,
			connection: { ...settings, credential },
		});
	}
}
