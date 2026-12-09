import { fn } from "storybook/test";
import preview from "#storybook/preview";
import type { FolderListViewProps } from "./FolderListView";
import { FolderListView } from "./FolderListView";

const meta = preview.type<{ args: FolderListViewProps }>().meta({
	title: "Mailbox/FolderList",
	render: (args) => <FolderListView {...args} />,
	args: {
		status: "ready",
		folders: [
			{
				path: "INBOX",
				name: "Inbox",
				delimiter: "/",
				subscribed: true,
				specialUse: "\\Inbox",
			},
			{
				path: "Sent",
				name: "Sent",
				delimiter: "/",
				subscribed: true,
				specialUse: "\\Sent",
			},
			{
				path: "Archive",
				name: "Archive",
				delimiter: "/",
				subscribed: true,
				specialUse: "\\Archive",
			},
		],
		activeFolder: "INBOX",
		onRefresh: fn(),
		onSelect: fn(),
	},
});

export const Default = meta.story({});
