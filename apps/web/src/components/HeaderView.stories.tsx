import { fn } from "storybook/test";
import preview from "../../.storybook/preview";
import { HeaderView } from "./HeaderView";
import { SessionControlsView } from "./SessionControlsView";
import { ThemeToggleView } from "./ThemeToggleView";

const meta = preview.meta({
	title: "Layout/Header",
	component: HeaderView,
	parameters: { layout: "fullscreen" },
	args: {
		currentPath: "/",
		sessionControls: <SessionControlsView state="signed-out" />,
		themeToggle: <ThemeToggleView mode="auto" onToggle={fn()} />,
	},
	argTypes: {
		currentPath: { control: "radio", options: ["/", "/about"] },
	},
});

export const Default = meta.story();
