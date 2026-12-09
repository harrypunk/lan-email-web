import type { Meta, StoryObj } from "@storybook/react";
import { action } from "storybook/actions";
import { HomeHeroView } from "./HomeHeroView";

const meta = {
	title: "Home/HomeHero",
	component: HomeHeroView,
	parameters: { layout: "fullscreen" },
	args: { onExplore: action("explore") },
} satisfies Meta<typeof HomeHeroView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = {
	args: { status: "loading" },
};

export const Unavailable: Story = {
	args: { status: "unavailable" },
};

export const SignedOut: Story = {
	args: { status: "signed-out", onLogin: action("login") },
};

export const SignedIn: Story = {
	args: {
		status: "signed-in",
		user: {
			id: "user-1",
			email: "person@example.test",
			displayName: "Example Person",
		},
	},
};
