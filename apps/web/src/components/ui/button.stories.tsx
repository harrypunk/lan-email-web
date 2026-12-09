import type { Meta, StoryObj } from "@storybook/react";
import { LogIn } from "lucide-react";
import { action } from "storybook/actions";
import { Button } from "./button";

const meta = {
	title: "UI/Button",
	component: Button,
	args: {
		children: "Continue",
		variant: "primary",
		size: "default",
		onClick: action("button-click"),
	},
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Outline: Story = {
	args: { variant: "outline" },
};

export const WithIcon: Story = {
	args: {
		children: (
			<>
				<LogIn className="h-4 w-4" aria-hidden="true" />
				Sign in
			</>
		),
	},
};

export const Disabled: Story = {
	args: { disabled: true, children: "Unavailable" },
};
