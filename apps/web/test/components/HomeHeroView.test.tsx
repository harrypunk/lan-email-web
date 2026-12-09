import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { HomeHeroView } from "../../src/components/HomeHeroView";

const user = {
	id: "user-1",
	email: "person@example.test",
	displayName: "Example Person",
};

describe("HomeHeroView", () => {
	test("does not show login while loading", () => {
		render(<HomeHeroView status="loading" onExplore={() => {}} />);
		expect(
			screen.getByRole("heading", {
				name: "Your mailboxes, at home on your LAN.",
			}),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Sign in with SSO" }),
		).toBeNull();
	});

	test("keeps login unavailable when session resolution fails", () => {
		render(<HomeHeroView status="unavailable" onExplore={() => {}} />);
		expect(
			screen.queryByRole("button", { name: "Sign in with SSO" }),
		).toBeNull();
		expect(screen.queryByText("Local session active")).toBeNull();
	});

	test("invokes login and explore callbacks without navigation", async () => {
		const onLogin = vi.fn();
		const onExplore = vi.fn();
		render(
			<HomeHeroView
				status="signed-out"
				onLogin={onLogin}
				onExplore={onExplore}
			/>,
		);

		await userEvent.click(
			screen.getByRole("button", { name: "Sign in with SSO" }),
		);
		await userEvent.click(
			screen.getByRole("button", { name: "Explore the architecture" }),
		);
		expect(onLogin).toHaveBeenCalledTimes(1);
		expect(onExplore).toHaveBeenCalledTimes(1);
	});

	test("welcomes the mock user when signed in", () => {
		render(
			<HomeHeroView status="signed-in" user={user} onExplore={() => {}} />,
		);
		expect(
			screen.getByRole("heading", { name: "Welcome back, Example Person." }),
		).toBeInTheDocument();
		expect(screen.getByText("Local session active")).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Sign in with SSO" }),
		).toBeNull();
	});
});
