import { AccountListContent } from "./AccountListContent";
import { AccountListHeader } from "./AccountListHeader";
import type { AccountListViewProps } from "./account-list-model";

export type {
	AccountActionHandler,
	AccountListViewProps,
	AccountSelectHandler,
} from "./account-list-model";

export function AccountListView(props: AccountListViewProps) {
	return (
		<section
			className="island-shell rounded-2xl p-4"
			aria-labelledby="account-list-title"
		>
			<AccountListHeader onAdd={props.onAdd} />
			<AccountListContent {...props} />
		</section>
	);
}
