import { RouterContextProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { HeaderView } from "#/components/HeaderView";
import { createStoryRouter, MemoryRouter } from "../router";

describe("HeaderView", () => {
	test("renders semantic links and independent session/theme state", async () => {
		const onThemeToggle = vi.fn();
		render(
			<MemoryRouter currentPath="/accounts">
				<HeaderView
					currentPath="/accounts"
					session={{ state: "signed-out" }}
					themeMode="auto"
					onThemeToggle={onThemeToggle}
				/>
			</MemoryRouter>,
		);

		expect(screen.getByRole("link", { name: "LAN Mail" })).toHaveAttribute(
			"href",
			"/",
		);
		expect(screen.getByRole("link", { name: "Accounts" })).toHaveAttribute(
			"href",
			"/accounts",
		);
		expect(screen.getByRole("link", { name: "Accounts" })).toHaveAttribute(
			"aria-current",
			"page",
		);
		expect(screen.queryByRole("link", { name: "Overview" })).toBeNull();
		expect(screen.queryByRole("link", { name: "Architecture" })).toBeNull();
		expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
			"href",
			"/auth/login",
		);

		await userEvent.click(
			screen.getByRole("button", {
				name: "Theme mode: auto. Click to switch to light mode.",
			}),
		);
		expect(onThemeToggle).toHaveBeenCalledTimes(1);
	});

	test("navigates with memory history without changing the browser URL", async () => {
		const router = createStoryRouter();
		render(
			<RouterContextProvider router={router}>
				<HeaderView
					currentPath="/"
					session={{ state: "signed-out" }}
					themeMode="auto"
					onThemeToggle={() => {}}
				/>
			</RouterContextProvider>,
		);

		await userEvent.click(screen.getByRole("link", { name: "Accounts" }));
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/accounts"),
		);
		expect(window.location.pathname).toBe("/");
	});
});
