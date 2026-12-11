import { fn } from "storybook/test";
import preview from "#storybook/preview";
import { ComposeFormView } from "./ComposeFormView";

const meta = preview.meta({
	title: "Webmail/ComposeForm",
	component: ComposeFormView,
	parameters: { layout: "fullscreen" },
	args: {
		status: "ready",
		onSubmit: fn(),
		onCancel: fn(),
	},
	argTypes: {
		status: { control: "radio", options: ["ready", "sending", "error"] },
	},
});

export const Default = meta.story();

export const SourceAccountSelection = meta.story({
	args: {
		sourceAccount: {
			accounts: [
				{ id: "account-1", userId: "user-1", email: "personal@example.test" },
				{ id: "account-2", userId: "user-1", email: "work@example.test" },
			],
			accountId: "account-1",
			onChange: fn(),
		},
	},
});

export const SourceUnavailable = meta.story({
	args: {
		sourceAccount: {
			accounts: [
				{ id: "account-1", userId: "user-1", email: "personal@example.test" },
			],
			accountId: "deleted-account",
			onChange: fn(),
		},
	},
});
