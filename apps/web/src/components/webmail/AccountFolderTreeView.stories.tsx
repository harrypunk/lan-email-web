import { fn } from "storybook/test";
import preview from "#storybook/preview";
import type {
	AccountFolderSection,
	AccountFolderTreeViewProps,
} from "./AccountFolderTreeView";
import { AccountFolderTreeView } from "./AccountFolderTreeView";

const accounts = [
	{ id: "account-1", userId: "user-1", email: "personal@example.test" },
	{ id: "account-2", userId: "user-1", email: "work@example.test" },
];
const inbox = {
	path: "INBOX",
	name: "Inbox",
	delimiter: "/",
	subscribed: true,
	specialUse: "\\Inbox",
};
const sent = {
	path: "Sent",
	name: "Sent",
	delimiter: "/",
	subscribed: true,
	specialUse: "\\Sent",
};

function sections(): AccountFolderSection[] {
	return [
		{
			account: accounts[0],
			expanded: true,
			folders: { status: "ready", folders: [inbox, sent] },
			onRefresh: fn(),
		},
		{
			account: accounts[1],
			expanded: false,
			folders: { status: "ready", folders: [inbox] },
			onRefresh: fn(),
		},
	];
}

const meta = preview.type<{ args: AccountFolderTreeViewProps }>().meta({
	title: "Webmail/AccountFolderTree",
	component: AccountFolderTreeView,
	parameters: { layout: "fullscreen" },
	decorators: [
		(Story) => (
			<div className="h-dvh w-80 border-r border-[var(--line)] bg-[var(--surface)]">
				<Story />
			</div>
		),
	],
	args: {
		sections: sections(),
		activeFolder: { accountId: "account-1", folderPath: "INBOX" },
		onToggleAccount: fn(),
	},
});

export const MultipleAccounts = meta.story({});

export const SingleAccount = meta.story({
	args: { sections: sections().slice(0, 1) },
});

export const Loading = meta.story({
	args: {
		sections: [
			{
				account: accounts[0],
				expanded: true,
				folders: { status: "loading" },
				onRefresh: fn(),
			},
		],
	},
});

export const IndependentFailure = meta.story({
	args: {
		sections: [
			{
				account: accounts[0],
				expanded: true,
				folders: { status: "error" },
				onRefresh: fn(),
			},
			{ ...sections()[1], expanded: true },
		],
	},
});

export const LongAddresses = meta.story({
	args: {
		sections: [
			{
				account: {
					id: "long-account",
					userId: "user-1",
					email: "a-very-long-mailbox-address@a-long-subdomain.example.test",
				},
				expanded: true,
				folders: {
					status: "ready",
					folders: [{ ...inbox, name: "A folder name that should truncate" }],
				},
				onRefresh: fn(),
			},
		],
	},
});
