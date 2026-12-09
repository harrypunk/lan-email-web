import { fn } from "storybook/test";
import preview from "#storybook/preview";
import { AccountFormView } from "./AccountFormView";

const meta = preview.meta({
	title: "Accounts/AccountForm",
	component: AccountFormView,
	parameters: { layout: "fullscreen" },
	args: {
		status: "ready",
		onSubmit: fn(),
		onCancel: fn(),
	},
	argTypes: {
		status: { control: "radio", options: ["ready", "saving", "error"] },
	},
});

export const Default = meta.story();
