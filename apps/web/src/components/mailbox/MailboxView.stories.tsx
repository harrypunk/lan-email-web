import { fn } from "storybook/test";
import preview from "#storybook/preview";
import type { MailboxViewProps } from "./MailboxView";
import { MailboxView } from "./MailboxView";

const meta = preview.type<{ args: MailboxViewProps }>().meta({
	title: "Mailbox/MailboxView",
	parameters: { layout: "fullscreen" },
	render: (args) => <MailboxView {...args} />,
	args: {
		accountEmail: "person@example.test",
		folders: {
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
			],
			activeFolder: "INBOX",
			onRefresh: fn(),
			onSelect: fn(),
		},
		messages: {
			status: "ready",
			page: {
				folder: "INBOX",
				total: 1,
				offset: 0,
				limit: 50,
				hasMore: false,
				messages: [
					{
						uid: 42,
						subject: "Welcome to LAN Mail",
						from: [{ name: "Example Person", address: "person@example.test" }],
						receivedAt: "2026-12-09T12:00:00.000Z",
						flags: [],
						size: 512,
					},
				],
			},
			selectedUid: 42,
			onRefresh: fn(),
			onSelect: fn(),
			onPage: fn(),
		},
		reader: {
			status: "ready",
			message: {
				uid: 42,
				subject: "Welcome to LAN Mail",
				from: [{ name: "Example Person", address: "person@example.test" }],
				receivedAt: "2026-12-09T12:00:00.000Z",
				flags: [],
				size: 512,
				text: "This mailbox uses only plain text.",
			},
			onClose: fn(),
		},
		onCompose: fn(),
	},
});

export const Default = meta.story({});
