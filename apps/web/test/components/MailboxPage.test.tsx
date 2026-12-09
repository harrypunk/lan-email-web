import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { FetchImplementation } from "#/lib/http";
import { MailboxPage } from "#/pages/MailboxPage";

const account = {
	id: "account-1",
	userId: "user-1",
	email: "person@example.test",
};
const summary = {
	uid: 42,
	subject: "Welcome to LAN Mail",
	from: [{ name: "Example Person", address: "person@example.test" }],
	receivedAt: "2026-12-09T12:00:00.000Z",
	flags: [],
	size: 128,
};

function createFetch(
	sent: unknown[],
	messagePageRequests: string[] = [],
	messageBody: { text: string; html: string | null } = {
		text: "Plain text body",
		html: null,
	},
): FetchImplementation {
	return async (input, init) => {
		const url = new URL(String(input), "https://mail.test");
		const method = init?.method ?? "GET";
		if (url.pathname === "/api/accounts" && method === "GET") {
			return Response.json({ accounts: [account] });
		}
		if (url.pathname === "/api/accounts/account-1/folders") {
			return Response.json({
				folders: [
					{
						path: "INBOX",
						name: "Inbox",
						delimiter: "/",
						subscribed: true,
						specialUse: "\\Inbox",
					},
				],
			});
		}
		if (url.pathname === "/api/accounts/account-1/messages/42") {
			return Response.json({ ...summary, ...messageBody });
		}
		if (
			url.pathname === "/api/accounts/account-1/messages" &&
			method === "POST"
		) {
			sent.push(JSON.parse(String(init?.body)));
			return new Response(null, { status: 204 });
		}
		if (url.pathname === "/api/accounts/account-1/messages") {
			messagePageRequests.push(url.search);
			return Response.json({
				folder: "INBOX",
				total: 1,
				offset: 0,
				limit: 50,
				hasMore: false,
				messages: [summary],
			});
		}
		throw new Error("Unexpected test request.");
	};
}

function renderPage() {
	return render(
		<QueryClientProvider client={new QueryClient()}>
			<MailboxPage accountId="account-1" />
		</QueryClientProvider>,
	);
}

afterEach(() => vi.unstubAllGlobals());

describe("MailboxPage", () => {
	test("loads an owned message through the real query wiring", async () => {
		vi.stubGlobal("fetch", createFetch([]));
		renderPage();

		const message = await screen.findByRole("button", {
			name: /Welcome to LAN Mail/,
		});
		await userEvent.click(message);
		expect(await screen.findByText("Plain text body")).toBeInTheDocument();
	});

	test("renders HTML and loads its remote image only after approval", async () => {
		vi.stubGlobal(
			"fetch",
			createFetch([], [], {
				text: "HTML fallback",
				html: `<p><strong>Formatted body</strong></p><img src="https://example.test/tracker.png" alt="Tracking pixel">`,
			}),
		);
		renderPage();

		await userEvent.click(
			await screen.findByRole("button", { name: /Welcome to LAN Mail/ }),
		);
		expect((await screen.findByText("Formatted body")).tagName).toBe("STRONG");
		expect(screen.queryByRole("img", { name: "Tracking pixel" })).toBeNull();

		await userEvent.click(
			screen.getByRole("button", { name: "Load image: Tracking pixel" }),
		);
		expect(screen.getByRole("img", { name: "Tracking pixel" })).toHaveAttribute(
			"src",
			"https://example.test/tracker.png",
		);
	});

	test("sends and closes compose through the real mutation wiring", async () => {
		const sent: unknown[] = [];
		const messagePageRequests: string[] = [];
		vi.stubGlobal("fetch", createFetch(sent, messagePageRequests));
		renderPage();

		await userEvent.click(
			await screen.findByRole("button", { name: "Compose" }),
		);
		fireEvent.change(screen.getByLabelText("To"), {
			target: { value: "recipient@example.test" },
		});
		fireEvent.change(screen.getByLabelText("Subject"), {
			target: { value: "Proof" },
		});
		fireEvent.change(screen.getByLabelText("Message"), {
			target: { value: "Hello" },
		});
		const form = screen.getByRole("form", { name: "New message" });
		await userEvent.click(
			within(form).getByRole("button", { name: "Send message" }),
		);

		await waitFor(() =>
			expect(screen.queryByRole("form", { name: "New message" })).toBeNull(),
		);
		expect(sent).toEqual([
			{ to: ["recipient@example.test"], subject: "Proof", text: "Hello" },
		]);
		expect(messagePageRequests).toHaveLength(2);
	});
});
