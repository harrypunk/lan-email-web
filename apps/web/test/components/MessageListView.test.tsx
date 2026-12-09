import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import type { MessageActionHandler } from "#/components/mailbox/MessageListView";
import { MessageListView } from "#/components/mailbox/MessageListView";

const page = {
	folder: "INBOX",
	total: 4,
	offset: 0,
	limit: 2,
	hasMore: true,
	messages: [
		{
			uid: 42,
			subject: "Welcome to LAN Mail",
			from: [{ name: "Example Person", address: "person@example.test" }],
			receivedAt: "2026-12-09T12:00:00.000Z",
			flags: [],
			size: 512,
		},
		{
			uid: 41,
			subject: "Homelab update",
			from: [{ address: "updates@example.test" }],
			receivedAt: "2026-12-08T12:00:00.000Z",
			flags: ["\\Seen"],
			size: 384,
		},
	],
};

describe("MessageListView", () => {
	test("announces loading", () => {
		render(<MessageListView status="loading" onRefresh={() => {}} />);
		expect(screen.getByRole("status")).toHaveTextContent("Loading messages");
	});

	test("invokes refresh after an error", async () => {
		const onRefresh = vi.fn();
		render(<MessageListView status="error" onRefresh={onRefresh} />);
		await userEvent.click(screen.getByRole("button", { name: "Try again" }));
		expect(onRefresh).toHaveBeenCalledTimes(1);
	});

	test("renders an empty page with pagination disabled", () => {
		render(
			<MessageListView
				status="ready"
				page={{ ...page, total: 0, hasMore: false, messages: [] }}
				selectedUid={null}
				onRefresh={() => {}}
				onSelect={() => {}}
				onPage={() => {}}
			/>,
		);
		expect(screen.getByText("No messages on this page.")).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Previous messages" }),
		).toBeDisabled();
		expect(
			screen.getByRole("button", { name: "Next messages" }),
		).toBeDisabled();
	});

	test("emits selection, next-page, and refresh actions", async () => {
		const uids: string[] = [];
		const offsets: string[] = [];
		const onSelect: MessageActionHandler = (event) => {
			uids.push(event.currentTarget.value);
		};
		const onPage: MessageActionHandler = (event) => {
			offsets.push(event.currentTarget.value);
		};
		const onRefresh = vi.fn();
		render(
			<MessageListView
				status="ready"
				page={page}
				selectedUid={42}
				onRefresh={onRefresh}
				onSelect={onSelect}
				onPage={onPage}
			/>,
		);

		expect(
			screen.getByRole("button", { name: /Welcome to LAN Mail/ }),
		).toHaveAttribute("aria-pressed", "true");
		await userEvent.click(
			screen.getByRole("button", { name: /Homelab update/ }),
		);
		await userEvent.click(
			screen.getByRole("button", { name: "Next messages" }),
		);
		await userEvent.click(
			screen.getByRole("button", { name: "Refresh messages" }),
		);
		expect(uids).toEqual(["41"]);
		expect(offsets).toEqual(["2"]);
		expect(onRefresh).toHaveBeenCalledTimes(1);
	});
});
