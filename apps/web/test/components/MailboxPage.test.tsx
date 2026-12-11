import type { MailAccount } from "@lan-mail/email-core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterContextProvider } from "@tanstack/react-router";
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
import { createStoryRouter } from "../router";

const account = {
	id: "account-1",
	userId: "user-1",
	email: "personal@example.test",
};
const workAccount = {
	id: "account-2",
	userId: "user-1",
	email: "work@example.test",
};
const summary = {
	uid: 42,
	subject: "Welcome to LAN Mail",
	from: [{ name: "Example Person", address: "personal@example.test" }],
	receivedAt: "2026-12-09T12:00:00.000Z",
	flags: [],
	size: 128,
};
const workSummary = {
	...summary,
	uid: 77,
	subject: "Work update",
	from: [{ name: "Coworker", address: "coworker@example.test" }],
};

interface FetchScenario {
	sent?: unknown[];
	messagePageRequests?: string[];
	messageBody?: { text: string; html: string | null };
	accounts?: readonly MailAccount[];
	sendPaths?: string[];
	folderRequests?: string[];
}

function createFetch({
	sent = [],
	messagePageRequests = [],
	messageBody = { text: "Plain text body", html: null },
	accounts = [account],
	sendPaths = [],
	folderRequests = [],
}: FetchScenario = {}): FetchImplementation {
	return async (input, init) => {
		const url = new URL(String(input), "https://mail.test");
		const method = init?.method ?? "GET";
		if (url.pathname === "/api/accounts" && method === "GET") {
			return Response.json({ accounts });
		}
		const folderMatch = url.pathname.match(
			/^\/api\/accounts\/([^/]+)\/folders$/,
		);
		if (folderMatch) {
			const accountId = decodeURIComponent(folderMatch[1]);
			folderRequests.push(accountId);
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
		const readMatch = url.pathname.match(
			/^\/api\/accounts\/([^/]+)\/messages\/(\d+)$/,
		);
		if (readMatch) {
			const accountId = decodeURIComponent(readMatch[1]);
			const uid = Number(readMatch[2]);
			if (accountId === account.id && uid === summary.uid) {
				return Response.json({ ...summary, ...messageBody });
			}
			if (accountId === workAccount.id && uid === workSummary.uid) {
				return Response.json({
					...workSummary,
					text: "Work account body",
					html: null,
				});
			}
			return new Response(null, { status: 404 });
		}
		const messagesMatch = url.pathname.match(
			/^\/api\/accounts\/([^/]+)\/messages$/,
		);
		if (messagesMatch) {
			const accountId = decodeURIComponent(messagesMatch[1]);
			const messageSummary =
				accountId === workAccount.id ? workSummary : summary;
			if (method === "POST") {
				sendPaths.push(accountId);
				sent.push(JSON.parse(String(init?.body)));
				return new Response(null, { status: 204 });
			}
			messagePageRequests.push(`${accountId}${url.search}`);
			return Response.json({
				folder: url.searchParams.get("folder") ?? "INBOX",
				total: 1,
				offset: 0,
				limit: 50,
				hasMore: false,
				messages: [messageSummary],
			});
		}
		throw new Error("Unexpected test request.");
	};
}

function renderPage(currentPath = "/mailbox") {
	const router = createStoryRouter(currentPath);
	render(
		<RouterContextProvider router={router}>
			<QueryClientProvider client={new QueryClient()}>
				<MailboxPage />
			</QueryClientProvider>
		</RouterContextProvider>,
	);
	return { router };
}

afterEach(() => vi.unstubAllGlobals());

describe("MailboxPage", () => {
	test("loads an owned message through the real query wiring", async () => {
		vi.stubGlobal("fetch", createFetch());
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
			createFetch({
				messageBody: {
					text: "HTML fallback",
					html: `<p><strong>Formatted body</strong></p><img src="https://example.test/tracker.png" alt="Tracking pixel">`,
				},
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
		vi.stubGlobal("fetch", createFetch({ sent, messagePageRequests }));
		renderPage();

		await userEvent.click(
			await screen.findByRole("button", { name: "Compose" }),
		);
		expect(screen.getByLabelText("From")).toHaveValue(account.id);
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

	test("loads folders on expansion and keeps read and send accounts independent", async () => {
		const sent: unknown[] = [];
		const sendPaths: string[] = [];
		const folderRequests: string[] = [];
		vi.stubGlobal(
			"fetch",
			createFetch({
				accounts: [account, workAccount],
				sent,
				sendPaths,
				folderRequests,
			}),
		);
		const { router } = renderPage();

		await screen.findByRole("button", { name: /Welcome to LAN Mail/ });
		expect(folderRequests).toEqual([account.id]);
		await userEvent.click(
			screen.getByRole("button", { name: workAccount.email }),
		);
		const workSection = screen.getByRole("region", { name: workAccount.email });
		await userEvent.click(
			await within(workSection).findByRole("link", { name: "Inbox" }),
		);
		await waitFor(() =>
			expect(router.state.location.search).toMatchObject({
				account: workAccount.id,
				folder: "INBOX",
			}),
		);
		await userEvent.click(
			await screen.findByRole("button", { name: /Work update/ }),
		);
		expect(await screen.findByText("Work account body")).toBeInTheDocument();

		await userEvent.click(screen.getByRole("button", { name: "Compose" }));
		expect(screen.getByLabelText("From")).toHaveValue(workAccount.id);
		await userEvent.selectOptions(screen.getByLabelText("From"), account.id);
		fireEvent.change(screen.getByLabelText("To"), {
			target: { value: "recipient@example.test" },
		});
		fireEvent.change(screen.getByLabelText("Message"), {
			target: { value: "Independent source" },
		});
		await userEvent.click(screen.getByRole("button", { name: "Send message" }));

		await waitFor(() =>
			expect(screen.queryByRole("form", { name: "New message" })).toBeNull(),
		);
		expect(sendPaths).toEqual([account.id]);
		expect(sent).toEqual([
			{
				to: ["recipient@example.test"],
				subject: "",
				text: "Independent source",
			},
		]);
		expect(folderRequests).toEqual([account.id, workAccount.id]);
		expect(screen.getByText("Work account body")).toBeInTheDocument();
	});

	test("redirects users without email accounts to account setup", async () => {
		vi.stubGlobal("fetch", createFetch({ accounts: [] }));
		const { router } = renderPage();

		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/accounts"),
		);
	});

	test("rejects an account ID outside the owned account list", async () => {
		const folderRequests: string[] = [];
		vi.stubGlobal("fetch", createFetch({ folderRequests }));
		renderPage("/mailbox?account=not-owned");

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"This account is not available.",
		);
		expect(folderRequests).toHaveLength(0);
	});
});
