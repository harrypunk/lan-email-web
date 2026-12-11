import {
	render as renderWithTestingLibrary,
	screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { describe, expect, test, vi } from "vitest";
import type { WebmailViewProps } from "#/components/webmail/WebmailView";
import { WebmailView } from "#/components/webmail/WebmailView";
import { MemoryRouter } from "../router";

const folder = {
	path: "INBOX",
	name: "Inbox",
	delimiter: "/",
	subscribed: true,
	specialUse: "\\Inbox",
};
const summary = {
	uid: 42,
	subject: "Welcome to LAN Mail",
	from: [{ name: "Example Person", address: "person@example.test" }],
	receivedAt: "2026-12-09T12:00:00.000Z",
	flags: [],
	size: 512,
};

function render(view: ReactElement) {
	return renderWithTestingLibrary(<MemoryRouter>{view}</MemoryRouter>);
}

function createProps(
	overrides: Partial<WebmailViewProps> = {},
): WebmailViewProps {
	return {
		sections: [
			{
				account: {
					id: "account-1",
					userId: "user-1",
					email: "person@example.test",
				},
				expanded: true,
				folders: {
					status: "ready",
					folders: [
						folder,
						{ ...folder, path: "Sent", name: "Sent", specialUse: "\\Sent" },
					],
				},
				onRefresh: () => {},
			},
		],
		activeFolder: { accountId: "account-1", folderPath: "INBOX" },
		onToggleAccount: () => {},
		messages: {
			status: "ready",
			page: {
				folder: "INBOX",
				total: 51,
				offset: 0,
				limit: 50,
				hasMore: true,
				messages: [summary],
			},
			selectedUid: null,
			onRefresh: () => {},
			onSelect: () => {},
			onPage: () => {},
		},
		reader: { status: "ready", message: null, onClose: () => {} },
		onCompose: () => {},
		...overrides,
	};
}

describe("WebmailView", () => {
	test("uses a full-width flex workspace with independent panes", async () => {
		const onCompose = vi.fn();
		render(<WebmailView {...createProps({ onCompose })} />);

		expect(
			screen.getByRole("region", { name: "Webmail workspace" }),
		).toHaveClass("flex", "h-full", "w-full", "overflow-hidden");
		expect(
			screen.getByRole("complementary", {
				name: "Accounts and folders",
			}),
		).toHaveClass("lg:w-64");
		expect(screen.getByRole("region", { name: "Message list" })).toHaveClass(
			"min-w-0",
			"flex-1",
		);
		expect(screen.getByRole("article", { name: "Message reader" })).toHaveClass(
			"hidden",
			"lg:flex",
		);
		expect(screen.getByRole("heading", { name: "Inbox" })).toBeInTheDocument();
		expect(screen.getByText("Select a message to read.")).toBeInTheDocument();

		await userEvent.click(screen.getByRole("button", { name: "Compose" }));
		expect(onCompose).toHaveBeenCalledTimes(1);
	});

	test("forwards account, message, refresh, and pagination commands", async () => {
		const onToggleAccount = vi.fn();
		const onMessageSelect = vi.fn();
		const onRefresh = vi.fn();
		const onPage = vi.fn();
		const props = createProps();
		render(
			<WebmailView
				{...props}
				onToggleAccount={onToggleAccount}
				messages={
					props.messages.status === "ready"
						? {
								...props.messages,
								onRefresh,
								onSelect: onMessageSelect,
								onPage,
							}
						: props.messages
				}
			/>,
		);

		expect(screen.getByRole("link", { name: "Sent" })).toHaveAttribute(
			"href",
			"/mailbox?account=account-1&folder=Sent",
		);
		await userEvent.click(
			screen.getByRole("button", { name: "person@example.test" }),
		);
		await userEvent.click(
			screen.getByRole("button", { name: /Welcome to LAN Mail/ }),
		);
		await userEvent.click(
			screen.getByRole("button", { name: "Refresh messages" }),
		);
		await userEvent.click(
			screen.getByRole("button", { name: "Next messages" }),
		);

		expect(onToggleAccount).toHaveBeenCalledTimes(1);
		expect(onMessageSelect).toHaveBeenCalledTimes(1);
		expect(onRefresh).toHaveBeenCalledTimes(1);
		expect(onPage).toHaveBeenCalledTimes(1);
	});

	test("switches the small-screen layout to the selected message", async () => {
		const onClose = vi.fn();
		const props = createProps();
		render(
			<WebmailView
				{...props}
				messages={
					props.messages.status === "ready"
						? { ...props.messages, selectedUid: summary.uid }
						: props.messages
				}
				reader={{
					status: "ready",
					message: { ...summary, text: "Plain-text message body.", html: null },
					onClose,
				}}
			/>,
		);

		expect(screen.getByRole("region", { name: "Message list" })).toHaveClass(
			"hidden",
			"lg:flex",
		);
		expect(
			screen.getByRole("article", { name: "Message reader" }),
		).not.toHaveClass("hidden");
		expect(screen.getByText("Plain-text message body.")).toBeInTheDocument();

		await userEvent.click(
			screen.getByRole("button", { name: "Close message" }),
		);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	test("presents compose in the reading pane without losing its callbacks", async () => {
		const onCancel = vi.fn();
		render(
			<WebmailView
				{...createProps({
					compose: { status: "ready", onSubmit: () => {}, onCancel },
				})}
			/>,
		);

		expect(
			screen.getByRole("region", { name: "Compose message" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("form", { name: "New message" }),
		).toBeInTheDocument();
		expect(screen.getByRole("region", { name: "Message list" })).toHaveClass(
			"hidden",
			"lg:flex",
		);

		await userEvent.click(
			screen.getByRole("button", { name: "Cancel compose" }),
		);
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	test("keeps retry actions available for pane failures", async () => {
		const onRetry = vi.fn();
		render(
			<WebmailView
				{...createProps({
					sections: [
						{
							...createProps().sections[0],
							folders: { status: "error" },
						},
					],
					messages: { status: "error", onRefresh: () => {} },
					reader: { status: "error", onClose: () => {}, onRetry },
				})}
			/>,
		);

		expect(screen.getAllByRole("button", { name: "Try again" })).toHaveLength(
			2,
		);
		await userEvent.click(screen.getByRole("button", { name: "Retry" }));
		expect(onRetry).toHaveBeenCalledTimes(1);
	});
});
