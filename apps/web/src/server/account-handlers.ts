import type { MailAccount } from "@lan-mail/email-core";
import type {
	ProvisionMailAccountInput,
	SessionReader,
} from "@lan-mail/email-core/server";
import { noStoreEmpty, noStoreJson } from "./http-response";
import { withSession } from "./session-boundary";

export interface AccountHandlerRepository {
	listForUser(userId: string): Promise<readonly MailAccount[]>;
	deleteOwned(accountId: string, userId: string): Promise<void>;
}

export interface AccountHandlerProvisioning {
	provision(
		userId: string,
		input: ProvisionMailAccountInput,
	): Promise<MailAccount>;
}

export function createAccountHandlers(
	accounts: AccountHandlerRepository,
	sessions: SessionReader,
	provisioning: AccountHandlerProvisioning,
) {
	return {
		createAccount(request: Request): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				const input = await readProvisioningInput(request);
				if (input === null) {
					return new Response(null, { status: 400 });
				}
				const account = await provisioning.provision(userId, input);
				return Response.json(
					{ account },
					{
						status: 201,
						headers: {
							"cache-control": "no-store",
							location: `/api/accounts/${account.id}`,
						},
					},
				);
			});
		},

		listAccounts(request: Request): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				const accountsForUser = await accounts.listForUser(userId);
				return noStoreJson({ accounts: accountsForUser });
			});
		},

		deleteAccount(request: Request, accountId: string): Promise<Response> {
			return withSession(request, sessions, async (userId) => {
				await accounts.deleteOwned(accountId, userId);
				return noStoreEmpty(204);
			});
		},
	};
}

const stringFields = [
	"email",
	"imapHost",
	"smtpHost",
	"username",
	"password",
] as const;
const portFields = ["imapPort", "smtpPort"] as const;
const secureFields = ["imapSecure", "smtpSecure"] as const;

async function readProvisioningInput(
	request: Request,
): Promise<ProvisionMailAccountInput | null> {
	const value: unknown = await request.json().catch(() => null);
	if (!isProvisioningInput(value)) {
		return null;
	}
	return {
		email: value.email,
		imapHost: value.imapHost,
		imapPort: value.imapPort,
		imapSecure: value.imapSecure,
		smtpHost: value.smtpHost,
		smtpPort: value.smtpPort,
		smtpSecure: value.smtpSecure,
		username: value.username,
		password: value.password,
	};
}

function isProvisioningInput(
	value: unknown,
): value is ProvisionMailAccountInput {
	if (typeof value !== "object" || value === null) {
		return false;
	}
	const candidate = value as Record<string, unknown>;
	return (
		stringFields.every((field) => typeof candidate[field] === "string") &&
		portFields.every((field) => typeof candidate[field] === "number") &&
		secureFields.every((field) => typeof candidate[field] === "boolean") &&
		(candidate.password as string).length > 0
	);
}
