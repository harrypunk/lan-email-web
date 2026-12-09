import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import type { MailboxViewProps } from "#/components/mailbox/MailboxView";
import { MailboxView } from "#/components/mailbox/MailboxView";

function props(onCompose: () => void): MailboxViewProps {
	return {
		accountEmail: "person@example.test",
		folders: {
			status: "ready",
			folders: [
				{
					path: "INBOX",
					name: "Inbox",
					delimiter: "/",
					subscribed: true,
					specialUse: "\\Inbox",
				},
			],
			activeFolder: "INBOX",
			onRefresh: () => {},
			onSelect: () => {},
		},
		messages: {
			status: "ready",
			page: {
				folder: "INBOX",
				total: 1,
				offset: 0,
				limit: 50,
				hasMore: false,
				messages: [],
			},
			selectedUid: null,
			onRefresh: () => {},
			onSelect: () => {},
			onPage: () => {},
		},
		reader: {
			status: "ready",
			message: null,
			onClose: () => {},
		},
		onCompose,
	};
}

describe("MailboxView", () => {
	test("composes folder, message, and reader views with a compose action", async () => {
		const onCompose = vi.fn();
		render(<MailboxView {...props(onCompose)} />);

		expect(
			screen.getByRole("heading", { name: "person@example.test" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("heading", { name: "Folders" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("heading", { name: "Messages" }),
		).toBeInTheDocument();
		expect(screen.getByText(/Select a message to read/)).toBeInTheDocument();

		await userEvent.click(screen.getByRole("button", { name: "Compose" }));
		expect(onCompose).toHaveBeenCalledTimes(1);
	});
});
