import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test } from "vitest";
import type { HomeHeroViewProps } from "#/components/HomeHeroView";
import { HomeHeroView } from "#/components/HomeHeroView";
import { MemoryRouter } from "../router";

const user = {
	id: "user-1",
	email: "person@example.test",
	displayName: "Example Person",
};

function renderHero(props: HomeHeroViewProps) {
	return render(<HomeHeroView {...props} />, {
		wrapper: ({ children }: { children: ReactNode }) => (
			<MemoryRouter>{children}</MemoryRouter>
		),
	});
}

describe("HomeHeroView", () => {
	test("does not show login while loading", () => {
		renderHero({ status: "loading" });
		expect(
			screen.getByRole("heading", {
				name: "Your mailboxes, at home on your LAN.",
			}),
		).toBeInTheDocument();
		expect(screen.queryByRole("link", { name: "Sign in with SSO" })).toBeNull();
	});

	test("keeps login unavailable when session resolution fails", () => {
		renderHero({ status: "unavailable" });
		expect(screen.queryByRole("link", { name: "Sign in with SSO" })).toBeNull();
		expect(screen.queryByText("Local session active")).toBeNull();
	});

	test("exposes semantic login and architecture links when signed out", () => {
		renderHero({ status: "signed-out" });
		expect(
			screen.getByRole("link", { name: "Sign in with SSO" }),
		).toHaveAttribute("href", "/auth/login");
		expect(
			screen.getByRole("link", { name: "Explore the architecture" }),
		).toHaveAttribute("href", "/about");
	});

	test("welcomes the mock user when signed in", () => {
		renderHero({ status: "signed-in", user });
		expect(
			screen.getByRole("heading", { name: "Welcome back, Example Person." }),
		).toBeInTheDocument();
		expect(screen.getByText("Local session active")).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "Open accounts" })).toHaveAttribute(
			"href",
			"/accounts",
		);
		expect(screen.queryByRole("link", { name: "Sign in with SSO" })).toBeNull();
	});
});
