import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { HeaderView } from "../../src/components/HeaderView";

describe("HeaderView", () => {
	test("emits navigation callbacks and renders independent control slots", async () => {
		const onNavigate = vi.fn();
		render(
			<HeaderView
				currentPath="/about"
				onNavigate={onNavigate}
				sessionControls={<span>Mock session controls</span>}
				themeToggle={<span>Mock theme controls</span>}
			/>,
		);

		expect(
			screen.getByRole("button", { name: "Overview" }),
		).not.toHaveAttribute("aria-current");
		expect(
			screen.getByRole("button", { name: "Architecture" }),
		).toHaveAttribute("aria-current", "page");
		expect(screen.getByText("Mock session controls")).toBeInTheDocument();
		expect(screen.getByText("Mock theme controls")).toBeInTheDocument();

		await userEvent.click(screen.getByRole("button", { name: "Architecture" }));
		await userEvent.click(screen.getByRole("button", { name: "LAN Mail" }));
		expect(onNavigate).toHaveBeenNthCalledWith(1, "/about");
		expect(onNavigate).toHaveBeenNthCalledWith(2, "/");
	});
});
