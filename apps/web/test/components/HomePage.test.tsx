import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterContextProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { FetchImplementation } from "#/lib/http";
import { HomePage } from "#/pages/HomePage";
import { createStoryRouter } from "../router";

const user = {
	id: "user-1",
	email: "person@example.test",
	displayName: "Example Person",
};
const account = {
	id: "account-1",
	userId: "user-1",
	email: "person@example.test",
};

afterEach(() => vi.unstubAllGlobals());

function renderHome(requestFetch: FetchImplementation) {
	vi.stubGlobal("fetch", requestFetch);
	const router = createStoryRouter();
	const queryClient = new QueryClient();
	const result = render(
		<RouterContextProvider router={router}>
			<QueryClientProvider client={queryClient}>
				<HomePage />
			</QueryClientProvider>
		</RouterContextProvider>,
	);
	return { ...result, router };
}

describe("HomePage", () => {
	test("shows only OpenID login when signed out", async () => {
		const requestFetch = vi.fn<FetchImplementation>(
			async () => new Response(null, { status: 401 }),
		);
		renderHome(requestFetch);

		expect(
			await screen.findByRole("link", { name: "OpenID login" }),
		).toHaveAttribute("href", "/auth/login");
		expect(screen.getAllByRole("link")).toHaveLength(1);
		expect(screen.queryByRole("heading")).toBeNull();
		expect(screen.queryByRole("navigation")).toBeNull();
		expect(requestFetch).toHaveBeenCalledTimes(1);
	});

	test("redirects a signed-in user to an owned mailbox", async () => {
		const { router } = renderHome(async (input) => {
			if (String(input) === "/auth/session") {
				return Response.json({ user });
			}
			if (String(input) === "/api/accounts") {
				return Response.json({ accounts: [account] });
			}
			throw new Error("Unexpected test request.");
		});
		const navigate = vi.spyOn(router, "navigate");

		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/mailbox/account-1"),
		);
		expect(navigate).toHaveBeenCalledWith(
			expect.objectContaining({
				to: "/mailbox/$accountId",
				params: { accountId: account.id },
				replace: true,
			}),
		);
		expect(screen.queryByRole("link", { name: "OpenID login" })).toBeNull();
	});

	test("redirects a signed-in user without an account to account setup", async () => {
		const { router } = renderHome(async (input) => {
			if (String(input) === "/auth/session") {
				return Response.json({ user });
			}
			if (String(input) === "/api/accounts") {
				return Response.json({ accounts: [] });
			}
			throw new Error("Unexpected test request.");
		});

		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/accounts"),
		);
		expect(screen.queryByRole("link", { name: "OpenID login" })).toBeNull();
	});

	test("offers a fresh login when session resolution fails", async () => {
		renderHome(async () => new Response(null, { status: 500 }));

		expect(
			await screen.findByRole("link", { name: "OpenID login" }),
		).toBeInTheDocument();
	});
});
