import { fn } from "storybook/test";
import preview from "#storybook/preview";
import type { WebmailViewProps } from "./WebmailView";
import { WebmailView } from "./WebmailView";

const sections: WebmailViewProps["sections"] = [
	{
		account: {
			id: "account-1",
			userId: "user-1",
			email: "person@example.test",
		},
		expanded: true,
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
				{
					path: "Archive",
					name: "Archive",
					delimiter: "/",
					subscribed: true,
					specialUse: "\\Archive",
				},
			],
		},
		onRefresh: fn(),
	},
];
const messages: Extract<
	WebmailViewProps["messages"],
	{ status: "ready" }
>["page"]["messages"] = [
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
		subject:
			"A much longer subject demonstrates truncation without widening the page",
		from: [{ name: "Homelab", address: "homelab@example.test" }],
		receivedAt: "2026-12-08T09:30:00.000Z",
		flags: ["\\Seen"],
		size: 1024,
	},
];
const message = {
	...messages[0],
	text: "Hello from your home network.\n\nThis reading pane uses the remaining width and wraps plain text without a decorative card.",
	html: null,
};

const meta = preview.type<{ args: WebmailViewProps }>().meta({
	title: "Webmail/Workspace",
	parameters: { layout: "fullscreen" },
	decorators: [
		(Story) => (
			<div className="h-dvh">
				<Story />
			</div>
		),
	],
	render: (args) => <WebmailView {...args} />,
	args: {
		sections,
		activeFolder: { accountId: "account-1", folderPath: "INBOX" },
		onToggleAccount: fn(),
		messages: {
			status: "ready",
			page: {
				folder: "INBOX",
				total: 2,
				offset: 0,
				limit: 50,
				hasMore: false,
				messages,
			},
			selectedUid: 42,
			onRefresh: fn(),
			onSelect: fn(),
			onPage: fn(),
		},
		reader: {
			status: "ready",
			message,
			onClose: fn(),
		},
		onCompose: fn(),
	},
});

export const Reading = meta.story({});

export const Compose = meta.story({
	args: {
		compose: { status: "ready", onSubmit: fn(), onCancel: fn() },
	},
});

export const Empty = meta.story({
	args: {
		messages: {
			status: "ready",
			page: {
				folder: "INBOX",
				total: 0,
				offset: 0,
				limit: 50,
				hasMore: false,
				messages: [],
			},
			selectedUid: null,
			onRefresh: fn(),
			onSelect: fn(),
			onPage: fn(),
		},
		reader: { status: "ready", message: null, onClose: fn() },
	},
});

export const Loading = meta.story({
	args: {
		sections: [{ ...sections[0], folders: { status: "loading" } }],
		messages: { status: "loading", onRefresh: fn() },
		reader: { status: "ready", message: null, onClose: fn() },
	},
});

export const Failure = meta.story({
	args: {
		sections: [{ ...sections[0], folders: { status: "error" } }],
		messages: { status: "error", onRefresh: fn() },
		reader: { status: "error", onClose: fn(), onRetry: fn() },
	},
});
