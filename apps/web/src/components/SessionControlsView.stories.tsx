import { fn } from "storybook/test";
import preview from "../../.storybook/preview";
import { SessionControlsView } from "./SessionControlsView";

const mockUser = {
	id: "user-1",
	email: "person@example.test",
	displayName: "Example Person",
};

const meta = preview.meta({
	title: "Session/SessionControls",
	component: SessionControlsView,
});

export const Loading = meta.story({
	args: { state: "loading" },
});

export const SessionError = meta.story({
	args: { state: "error", onRetry: fn() },
});

export const SignedOut = meta.story({
	args: { state: "signed-out" },
});

export const SignedIn = meta.story({
	args: { state: "signed-in", user: mockUser, onLogout: fn() },
});

export const SigningOut = meta.story({
	args: {
		state: "signed-in",
		user: mockUser,
		isLoggingOut: true,
		onLogout: fn(),
	},
});

export const LogoutError = meta.story({
	args: {
		state: "signed-in",
		user: mockUser,
		hasLogoutError: true,
		onLogout: fn(),
	},
});
