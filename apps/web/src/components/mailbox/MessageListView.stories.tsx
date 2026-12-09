import { fn } from "storybook/test";
import preview from "#storybook/preview";
import type { MessageListViewProps } from "./MessageListView";
import { MessageListView } from "./MessageListView";

const meta = preview.type<{ args: MessageListViewProps }>().meta({
	title: "Mailbox/MessageList",
	render: (args) => <MessageListView {...args} />,
	args: {
		status: "ready",
		page: {
			folder: "INBOX",
			total: 4,
			offset: 0,
			limit: 2,
			hasMore: true,
			messages: [
				{
					uid: 42,
					subject: "Welcome to LAN Mail",
					from: [{ name: "Example Person", address: "person@example.test" }],
					receivedAt: "2026-12-09T12:00:00.000Z",
					flags: [],
					size: 512,
				},
				{
					uid: 41,
					subject: "Homelab update",
					from: [{ address: "updates@example.test" }],
					receivedAt: "2026-12-08T12:00:00.000Z",
					flags: ["\\Seen"],
					size: 384,
				},
			],
		},
		selectedUid: 42,
		onRefresh: fn(),
		onSelect: fn(),
		onPage: fn(),
	},
});

export const Default = meta.story({});
