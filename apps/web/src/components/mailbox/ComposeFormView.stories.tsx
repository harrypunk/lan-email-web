import { fn } from "storybook/test";
import preview from "#storybook/preview";
import { ComposeFormView } from "./ComposeFormView";

const meta = preview.meta({
	title: "Mailbox/ComposeForm",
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
