import type { MailAccount } from "@lan-mail/email-core";
import { Link } from "@tanstack/react-router";
import { Mail, Trash2 } from "lucide-react";
import { Button } from "#/components/ui/button";
import { cn } from "#/lib/utils";
import type {
	AccountActionHandler,
	AccountSelectHandler,
} from "./account-list-model";

export function AccountListItem({
	account,
	isSelected,
	onSelect,
	onDelete,
}: {
	account: MailAccount;
	isSelected: boolean;
	onSelect: AccountSelectHandler;
	onDelete: AccountActionHandler;
}) {
	return (
		<li className="flex items-center gap-2 py-2">
			<Button
				asChild
				variant="ghost"
				size="sm"
				className={cn(
					"min-w-0 flex-1 justify-start",
					isSelected && "bg-[var(--link-bg-hover)]",
				)}
			>
				<Link
					to="/mailbox"
					search={{ account: account.id, folder: "INBOX" }}
					onClick={() => onSelect(account.id)}
					aria-current={isSelected ? "page" : undefined}
				>
					<Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
					<span className="truncate">{account.email}</span>
				</Link>
			</Button>
			<Button
				type="button"
				name="accountId"
				value={account.id}
				variant="ghost"
				size="icon"
				onClick={onDelete}
				aria-label={`Delete ${account.email}`}
				title={`Delete ${account.email}`}
			>
				<Trash2 className="h-4 w-4" aria-hidden="true" />
			</Button>
		</li>
	);
}
