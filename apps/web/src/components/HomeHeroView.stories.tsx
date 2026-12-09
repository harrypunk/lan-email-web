import type { Meta, StoryObj } from "@storybook/react";
import { HomeHeroView } from "./HomeHeroView";

const meta = {
	title: "Home/HomeHero",
	component: HomeHeroView,
	parameters: { layout: "fullscreen" },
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
	args: { status: "signed-out" },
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
