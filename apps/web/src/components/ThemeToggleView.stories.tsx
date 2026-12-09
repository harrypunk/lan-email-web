import { fn } from "storybook/test";
import preview from "../../.storybook/preview";
import { ThemeToggleView, themeModes } from "./ThemeToggleView";

const meta = preview.meta({
	title: "Theme/ThemeToggle",
	component: ThemeToggleView,
	args: { mode: "auto", onToggle: fn() },
	argTypes: {
		mode: { control: "radio", options: themeModes },
	},
});

export const Default = meta.story();
