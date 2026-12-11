import type { MailAccount } from "@lan-mail/email-core";
import { ComposeFieldView, composeFieldClassName } from "./ComposeFieldView";

export interface ComposeSourceAccountProps {
	accounts: readonly MailAccount[];
	accountId: string;
	onChange: (accountId: string) => void;
}

export function SourceAccountFieldView({
	source,
	isSending,
	unavailable,
}: {
	source: ComposeSourceAccountProps;
	isSending: boolean;
	unavailable: boolean;
}) {
	return (
		<ComposeFieldView id="compose-from" label="From">
			<select
				id="compose-from"
				name="sourceAccountId"
				required
				value={source.accountId}
				onChange={(event) => source.onChange(event.target.value)}
				disabled={isSending || unavailable}
				aria-invalid={unavailable}
				aria-describedby={unavailable ? "compose-source-error" : undefined}
				className={composeFieldClassName}
			>
				{unavailable && (
					<option value={source.accountId} disabled>
						Unavailable account
					</option>
				)}
				{source.accounts.map((account) => (
					<option key={account.id} value={account.id}>
						{account.email}
					</option>
				))}
			</select>
			{unavailable && (
				<p
					id="compose-source-error"
					role="alert"
					className="m-0 text-sm text-[var(--sea-ink-soft)]"
				>
					The selected source account is unavailable.
				</p>
			)}
		</ComposeFieldView>
	);
}
