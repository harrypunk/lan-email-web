import type { Meta, StoryObj } from "@storybook/react";
import { action } from "storybook/actions";
import { ThemeToggleView, themeModes } from "./ThemeToggleView";

const meta = {
	title: "Theme/ThemeToggle",
	component: ThemeToggleView,
	args: { mode: "auto", onToggle: action("toggle-theme") },
	argTypes: {
		mode: { control: "radio", options: themeModes },
	},
} satisfies Meta<typeof ThemeToggleView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
