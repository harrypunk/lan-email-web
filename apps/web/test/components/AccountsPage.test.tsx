import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { FetchImplementation } from "#/lib/http";
import { AccountsPage } from "#/pages/AccountsPage";
import { MemoryRouter } from "../router";

const fields = [
	["Email", "person@example.test"],
	["Username", "person@example.test"],
	["Password", "test-password"],
	["IMAP host", "imap.example.test"],
	["IMAP port", "993"],
	["SMTP host", "smtp.example.test"],
	["SMTP port", "465"],
] as const;

afterEach(() => vi.unstubAllGlobals());

describe("AccountsPage", () => {
	test("creates an account and refreshes the real list wiring", async () => {
		let account: { id: string; userId: string; email: string } | null = null;
		const requestFetch: FetchImplementation = async (input, init) => {
			const method = init?.method ?? "GET";
			if (String(input) === "/api/accounts" && method === "GET") {
				return Response.json({ accounts: account ? [account] : [] });
			}
			if (String(input) === "/api/accounts" && method === "POST") {
				const body = JSON.parse(String(init?.body)) as { email: string };
				account = {
					id: "account-1",
					userId: "user-1",
					email: body.email,
				};
				return Response.json({ account }, { status: 201 });
			}
			throw new Error("Unexpected test request.");
		};
		vi.stubGlobal("fetch", requestFetch);
		const queryClient = new QueryClient();
		render(
			<MemoryRouter>
				<QueryClientProvider client={queryClient}>
					<AccountsPage />
				</QueryClientProvider>
			</MemoryRouter>,
		);

		await userEvent.click(screen.getByRole("button", { name: "Add account" }));
		for (const [label, value] of fields) {
			fireEvent.change(screen.getByLabelText(label), { target: { value } });
		}
		const form = screen.getByRole("form", { name: "Add account" });
		await userEvent.click(
			within(form).getByRole("button", { name: "Add account" }),
		);

		expect(await screen.findByText("person@example.test")).toBeInTheDocument();
		expect(screen.queryByRole("form", { name: "Add account" })).toBeNull();
	});
});
