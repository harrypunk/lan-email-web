import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "storybook/test";
import { HeaderView } from "./HeaderView";
import { SessionControlsView } from "./SessionControlsView";
import { ThemeToggleView } from "./ThemeToggleView";

const meta = {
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
} satisfies Meta<typeof HeaderView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
