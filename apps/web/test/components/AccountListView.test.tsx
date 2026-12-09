import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import type { AccountActionHandler } from "#/components/accounts/AccountListView";
import { AccountListView } from "#/components/accounts/AccountListView";

const accounts = [
	{ id: "account-1", userId: "user-1", email: "person@example.test" },
	{ id: "account-2", userId: "user-1", email: "work@example.test" },
];

describe("AccountListView", () => {
	test("announces loading", () => {
		render(<AccountListView status="loading" onAdd={() => {}} />);
		expect(screen.getByRole("status")).toHaveTextContent("Loading accounts");
	});

	test("invokes retry after a load error", async () => {
		const onRetry = vi.fn();
		render(
			<AccountListView status="error" onAdd={() => {}} onRetry={onRetry} />,
		);

		await userEvent.click(screen.getByRole("button", { name: "Retry" }));
		expect(onRetry).toHaveBeenCalledTimes(1);
	});

	test("shows the empty state and invokes add", async () => {
		const onAdd = vi.fn();
		render(
			<AccountListView
				status="ready"
				accounts={[]}
				onAdd={onAdd}
				onSelect={() => {}}
				onDelete={() => {}}
			/>,
		);

		expect(screen.getByText(/No accounts yet/)).toBeInTheDocument();
		await userEvent.click(screen.getByRole("button", { name: "Add account" }));
		expect(onAdd).toHaveBeenCalledTimes(1);
	});

	test("emits account IDs for selection and deletion", async () => {
		const selected: string[] = [];
		const deleted: string[] = [];
		const onSelect: AccountActionHandler = (event) => {
			selected.push(event.currentTarget.value);
		};
		const onDelete: AccountActionHandler = (event) => {
			deleted.push(event.currentTarget.value);
		};
		render(
			<AccountListView
				status="ready"
				accounts={accounts}
				selectedId="account-1"
				onAdd={() => {}}
				onSelect={onSelect}
				onDelete={onDelete}
			/>,
		);

		const selectedAccount = screen.getByRole("button", {
			name: "person@example.test",
		});
		expect(selectedAccount).toHaveAttribute("aria-pressed", "true");
		await userEvent.click(selectedAccount);
		await userEvent.click(
			screen.getByRole("button", { name: "Delete work@example.test" }),
		);
		expect(selected).toEqual(["account-1"]);
		expect(deleted).toEqual(["account-2"]);
	});
});
