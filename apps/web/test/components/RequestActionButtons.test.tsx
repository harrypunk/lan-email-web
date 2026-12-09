import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { RefreshButton } from "#/components/ui/refresh-button";
import { RetryButton } from "#/components/ui/retry-button";

describe("request action buttons", () => {
	test("refresh exposes its specific accessible label and callback", async () => {
		const onRefresh = vi.fn();
		render(<RefreshButton label="Refresh folders" onRefresh={onRefresh} />);

		const refresh = screen.getByRole("button", { name: "Refresh folders" });
		expect(refresh).toHaveAttribute("title", "Refresh folders");
		await userEvent.click(refresh);
		expect(onRefresh).toHaveBeenCalledTimes(1);
	});

	test("retry supports default and custom labels", async () => {
		const onRetry = vi.fn();
		render(
			<>
				<RetryButton onRetry={onRetry} />
				<RetryButton onRetry={onRetry}>Try again</RetryButton>
				<RetryButton onRetry={onRetry}>Retry session</RetryButton>
			</>,
		);

		await userEvent.click(screen.getByRole("button", { name: "Retry" }));
		await userEvent.click(screen.getByRole("button", { name: "Try again" }));
		await userEvent.click(
			screen.getByRole("button", { name: "Retry session" }),
		);
		expect(onRetry).toHaveBeenCalledTimes(3);
	});

	test("both actions support disabled states", async () => {
		const onRefresh = vi.fn();
		const onRetry = vi.fn();
		render(
			<>
				<RefreshButton
					label="Refresh messages"
					onRefresh={onRefresh}
					disabled
				/>
				<RetryButton onRetry={onRetry} disabled />
			</>,
		);

		const refresh = screen.getByRole("button", { name: "Refresh messages" });
		const retry = screen.getByRole("button", { name: "Retry" });
		expect(refresh).toBeDisabled();
		expect(retry).toBeDisabled();
		await userEvent.click(refresh);
		await userEvent.click(retry);
		expect(onRefresh).not.toHaveBeenCalled();
		expect(onRetry).not.toHaveBeenCalled();
	});
});
