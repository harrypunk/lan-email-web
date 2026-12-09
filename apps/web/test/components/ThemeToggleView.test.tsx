import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import type { ThemeMode } from "../../src/components/ThemeToggleView";
import { ThemeToggleView } from "../../src/components/ThemeToggleView";

const cases: Array<{ mode: ThemeMode; label: string; next: ThemeMode }> = [
	{ mode: "light", label: "Light", next: "dark" },
	{ mode: "dark", label: "Dark", next: "auto" },
	{ mode: "auto", label: "Auto", next: "light" },
];

describe("ThemeToggleView", () => {
	test.each(cases)("$mode mode invokes the toggle callback", async ({
		mode,
		label,
		next,
	}) => {
		const onToggle = vi.fn();
		render(<ThemeToggleView mode={mode} onToggle={onToggle} />);
		const button = screen.getByRole("button", {
			name: `Theme mode: ${mode}. Click to switch to ${next} mode.`,
		});

		expect(button).toHaveTextContent(label);
		await userEvent.click(button);
		expect(onToggle).toHaveBeenCalledTimes(1);
	});
});
