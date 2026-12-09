import type { Meta, StoryObj } from "@storybook/react";
import { action } from "storybook/actions";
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
	args: { state: "error", onRetry: action("retry-session") },
};

export const SignedOut: Story = {
	args: { state: "signed-out", onLogin: action("login") },
};

export const SignedIn: Story = {
	args: {
		state: "signed-in",
		user: mockUser,
		onLogout: action("logout"),
	},
};

export const SigningOut: Story = {
	args: {
		state: "signed-in",
		user: mockUser,
		isLoggingOut: true,
		onLogout: action("logout"),
	},
};

export const LogoutError: Story = {
	args: {
		state: "signed-in",
		user: mockUser,
		hasLogoutError: true,
		onLogout: action("logout"),
	},
};
