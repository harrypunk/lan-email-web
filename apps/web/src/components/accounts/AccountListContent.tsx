import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { AccountListItem } from "./AccountListItem";
import type { AccountListViewProps } from "./account-list-model";

export function AccountListContent(props: AccountListViewProps) {
	if (props.status === "loading") {
		return <Spinner label="Loading accounts" className="my-6" />;
	}
	if (props.status === "error") {
		return (
			<div className="mt-5 space-y-3">
				<p className="m-0 text-sm text-[var(--sea-ink-soft)]">
					Accounts could not be loaded.
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={props.onRetry}
				>
					Retry
				</Button>
			</div>
		);
	}
	if (props.accounts.length === 0) {
		return (
			<p className="mb-0 mt-5 text-sm text-[var(--sea-ink-soft)]">
				No accounts yet. Add an IMAP/SMTP account to get started.
			</p>
		);
	}

	return (
		<ul className="m-0 mt-4 list-none divide-y divide-[var(--line)] p-0">
			{props.accounts.map((account) => (
				<AccountListItem
					key={account.id}
					account={account}
					isSelected={account.id === props.selectedId}
					onSelect={props.onSelect}
					onDelete={props.onDelete}
				/>
			))}
		</ul>
	);
}
