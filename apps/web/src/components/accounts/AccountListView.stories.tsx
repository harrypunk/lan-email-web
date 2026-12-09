import { fn } from "storybook/test";
import preview from "#storybook/preview";
import type { AccountListViewProps } from "./AccountListView";
import { AccountListView } from "./AccountListView";

const meta = preview.type<{ args: AccountListViewProps }>().meta({
	title: "Accounts/AccountList",
	render: (args) => <AccountListView {...args} />,
	args: {
		status: "ready",
		accounts: [
			{
				id: "account-1",
				userId: "user-1",
				email: "person@example.test",
			},
			{
				id: "account-2",
				userId: "user-1",
				email: "work@example.test",
			},
		],
		selectedId: "account-1",
		onAdd: fn(),
		onSelect: fn(),
		onDelete: fn(),
	},
});

export const Default = meta.story({});

export const Empty = Default.extend({
	args: { accounts: [] },
});
