import { fn } from "storybook/test";
import preview from "#storybook/preview";
import { HeaderView } from "./HeaderView";
import { themeModes } from "./ThemeToggleView";

const meta = preview.meta({
	title: "Layout/Header",
	component: HeaderView,
	parameters: { layout: "fullscreen" },
	args: {
		currentPath: "/",
		session: { state: "signed-out" },
		themeMode: "auto",
		onThemeToggle: fn(),
	},
	argTypes: {
		currentPath: { control: "radio", options: ["/", "/accounts", "/about"] },
		themeMode: { control: "radio", options: themeModes },
	},
});

export const Default = meta.story();
