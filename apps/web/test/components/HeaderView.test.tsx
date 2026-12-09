import { RouterContextProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { HeaderView } from "../../src/components/HeaderView";
import { createStoryRouter, MemoryRouter } from "../router";

describe("HeaderView", () => {
	test("renders semantic links, active route, and independent control slots", () => {
		render(
			<MemoryRouter currentPath="/about">
				<HeaderView
					currentPath="/about"
					sessionControls={<span>Mock session controls</span>}
					themeToggle={<span>Mock theme controls</span>}
				/>
			</MemoryRouter>,
		);

		expect(screen.getByRole("link", { name: "LAN Mail" })).toHaveAttribute(
			"href",
			"/",
		);
		expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute(
			"aria-current",
		);
		expect(screen.getByRole("link", { name: "Architecture" })).toHaveAttribute(
			"aria-current",
			"page",
		);
		expect(screen.getByText("Mock session controls")).toBeInTheDocument();
		expect(screen.getByText("Mock theme controls")).toBeInTheDocument();
	});

	test("navigates with memory history without changing the browser URL", async () => {
		const router = createStoryRouter();
		render(
			<RouterContextProvider router={router}>
				<HeaderView currentPath="/" sessionControls={null} themeToggle={null} />
			</RouterContextProvider>,
		);

		await userEvent.click(screen.getByRole("link", { name: "Architecture" }));
		await waitFor(() => expect(router.state.location.pathname).toBe("/about"));
		expect(window.location.pathname).toBe("/");
	});
});
