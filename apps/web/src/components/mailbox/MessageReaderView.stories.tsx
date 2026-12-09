import { fn } from "storybook/test";
import preview from "#storybook/preview";
import type { MessageReaderViewProps } from "./MessageReaderView";
import { MessageReaderView } from "./MessageReaderView";

const meta = preview.type<{ args: MessageReaderViewProps }>().meta({
	title: "Mailbox/MessageReader",
	parameters: { layout: "fullscreen" },
	render: (args) => <MessageReaderView {...args} />,
	args: {
		status: "ready",
		message: {
			uid: 42,
			subject: "Welcome to LAN Mail",
			from: [{ name: "Example Person", address: "person@example.test" }],
			receivedAt: "2026-12-09T12:00:00.000Z",
			flags: [],
			size: 512,
			text: "Plain text only.\n<strong>This remains text, not HTML.</strong>",
		},
		onClose: fn(),
	},
});

export const Default = meta.story({});

export const Empty = Default.extend({
	args: { message: null },
});
