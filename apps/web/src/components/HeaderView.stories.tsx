import type { Meta, StoryObj } from "@storybook/react";
import { action } from "storybook/actions";
import { HeaderView } from "./HeaderView";
import { SessionControlsView } from "./SessionControlsView";
import { ThemeToggleView } from "./ThemeToggleView";

const meta = {
	title: "Layout/Header",
	component: HeaderView,
	parameters: { layout: "fullscreen" },
	args: {
		currentPath: "/",
		onNavigate: action("navigate"),
		sessionControls: (
			<SessionControlsView state="signed-out" onLogin={action("login")} />
		),
		themeToggle: <ThemeToggleView mode="auto" onToggle={() => {}} />,
	},
	argTypes: {
		currentPath: { control: "radio", options: ["/", "/about"] },
	},
} satisfies Meta<typeof HeaderView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
