import { Plus } from "lucide-react";
import { Button } from "#/components/ui/button";
import type { AccountActionHandler } from "./account-list-model";

export function AccountListHeader({ onAdd }: { onAdd: AccountActionHandler }) {
	return (
		<div className="flex items-center justify-between gap-3">
			<h2 id="account-list-title" className="m-0 text-base font-semibold">
				Accounts
			</h2>
			<Button type="button" variant="outline" size="sm" onClick={onAdd}>
				<Plus className="h-4 w-4" aria-hidden="true" />
				Add account
			</Button>
		</div>
	);
}
