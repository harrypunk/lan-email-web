import * as v from "valibot";

export interface MailboxSearch {
	account?: string;
	folder?: string;
}

const mailboxSearchSchema = v.object({
	account: v.optional(v.string()),
	folder: v.optional(v.string()),
});

export function validateMailboxSearch(
	search: Record<string, unknown>,
): MailboxSearch {
	const parsed = v.safeParse(mailboxSearchSchema, search);
	if (!parsed.success) {
		return {};
	}
	return {
		account: nonBlank(parsed.output.account),
		folder: nonBlank(parsed.output.folder),
	};
}

function nonBlank(value: string | undefined): string | undefined {
	return value !== undefined && value.trim().length > 0 ? value : undefined;
}
