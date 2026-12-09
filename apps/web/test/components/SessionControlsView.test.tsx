import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { SessionControlsView } from "../../src/components/SessionControlsView";

const user = {
	id: "user-1",
	email: "person@example.test",
	displayName: "Example Person",
};

describe("SessionControlsView", () => {
	test("announces session loading", () => {
		render(<SessionControlsView state="loading" />);
		expect(screen.getByRole("status")).toHaveTextContent(
			"Checking local session",
		);
	});

	test("invokes retry for a session error", async () => {
		const onRetry = vi.fn();
		render(<SessionControlsView state="error" onRetry={onRetry} />);

		await userEvent.click(
			screen.getByRole("button", { name: "Retry session" }),
		);
		expect(onRetry).toHaveBeenCalledTimes(1);
	});

	test("invokes login without navigating while signed out", async () => {
		const onLogin = vi.fn();
		render(<SessionControlsView state="signed-out" onLogin={onLogin} />);

		await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
		expect(onLogin).toHaveBeenCalledTimes(1);
	});

	test("shows the mock user and invokes logout", async () => {
		const onLogout = vi.fn();
		render(
			<SessionControlsView state="signed-in" user={user} onLogout={onLogout} />,
		);

		expect(screen.getByText("Example Person")).toBeInTheDocument();
		await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
		expect(onLogout).toHaveBeenCalledTimes(1);
	});

	test("disables logout while signing out", () => {
		render(
			<SessionControlsView
				state="signed-in"
				user={user}
				isLoggingOut={true}
				onLogout={() => {}}
			/>,
		);

		expect(screen.getByRole("button")).toBeDisabled();
		expect(screen.getByText("Signing out")).toBeInTheDocument();
	});

	test("offers retry after a logout failure", () => {
		render(
			<SessionControlsView
				state="signed-in"
				user={user}
				hasLogoutError={true}
				onLogout={() => {}}
			/>,
		);

		expect(
			screen.getByRole("button", { name: "Retry sign out" }),
		).toHaveAttribute("title", "Sign out failed. Try again.");
	});
});
