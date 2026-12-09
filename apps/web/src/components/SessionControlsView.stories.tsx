import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "storybook/test";
import { SessionControlsView } from "./SessionControlsView";

const mockUser = {
	id: "user-1",
	email: "person@example.test",
	displayName: "Example Person",
};

const meta = {
	title: "Session/SessionControls",
	component: SessionControlsView,
} satisfies Meta<typeof SessionControlsView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = {
	args: { state: "loading" },
};

export const SessionError: Story = {
	args: { state: "error", onRetry: fn() },
};

export const SignedOut: Story = {
	args: { state: "signed-out" },
};

export const SignedIn: Story = {
	args: { state: "signed-in", user: mockUser, onLogout: fn() },
};

export const SigningOut: Story = {
	args: {
		state: "signed-in",
		user: mockUser,
		isLoggingOut: true,
		onLogout: fn(),
	},
};

export const LogoutError: Story = {
	args: {
		state: "signed-in",
		user: mockUser,
		hasLogoutError: true,
		onLogout: fn(),
	},
};
