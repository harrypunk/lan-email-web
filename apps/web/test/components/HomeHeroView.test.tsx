import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { HomeHeroView } from "../../src/components/HomeHeroView";

const user = {
	id: "user-1",
	email: "person@example.test",
	displayName: "Example Person",
};

describe("HomeHeroView", () => {
	test("does not show login while loading", () => {
		render(<HomeHeroView status="loading" />);
		expect(
			screen.getByRole("heading", {
				name: "Your mailboxes, at home on your LAN.",
			}),
		).toBeInTheDocument();
		expect(screen.queryByRole("link", { name: "Sign in with SSO" })).toBeNull();
	});

	test("keeps login unavailable when session resolution fails", () => {
		render(<HomeHeroView status="unavailable" />);
		expect(screen.queryByRole("link", { name: "Sign in with SSO" })).toBeNull();
		expect(screen.queryByText("Local session active")).toBeNull();
	});

	test("shows the SSO login action when signed out", () => {
		render(<HomeHeroView status="signed-out" />);
		expect(
			screen.getByRole("link", { name: "Sign in with SSO" }),
		).toHaveAttribute("href", "/auth/login");
	});

	test("welcomes the mock user when signed in", () => {
		render(<HomeHeroView status="signed-in" user={user} />);
		expect(
			screen.getByRole("heading", { name: "Welcome back, Example Person." }),
		).toBeInTheDocument();
		expect(screen.getByText("Local session active")).toBeInTheDocument();
		expect(screen.queryByRole("link", { name: "Sign in with SSO" })).toBeNull();
	});
});
