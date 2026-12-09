import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import type { FolderActionHandler } from "#/components/mailbox/FolderListView";
import { FolderListView } from "#/components/mailbox/FolderListView";

const folders = [
	{
		path: "INBOX",
		name: "Inbox",
		delimiter: "/",
		subscribed: true,
		specialUse: "\\Inbox",
	},
	{
		path: "Sent",
		name: "Sent",
		delimiter: "/",
		subscribed: true,
		specialUse: "\\Sent",
	},
];

describe("FolderListView", () => {
	test("announces loading", () => {
		render(<FolderListView status="loading" onRefresh={() => {}} />);
		expect(screen.getByRole("status")).toHaveTextContent("Loading folders");
	});

	test("invokes refresh after an error", async () => {
		const onRefresh = vi.fn();
		render(<FolderListView status="error" onRefresh={onRefresh} />);

		await userEvent.click(screen.getByRole("button", { name: "Try again" }));
		expect(onRefresh).toHaveBeenCalledTimes(1);
	});

	test("renders an empty folder state", () => {
		render(
			<FolderListView
				status="ready"
				folders={[]}
				activeFolder={null}
				onRefresh={() => {}}
				onSelect={() => {}}
			/>,
		);
		expect(screen.getByText(/No folders are available/)).toBeInTheDocument();
	});

	test("emits folder selection and refresh actions", async () => {
		const selected: string[] = [];
		const onSelect: FolderActionHandler = (event) => {
			selected.push(event.currentTarget.value);
		};
		const onRefresh = vi.fn();
		render(
			<FolderListView
				status="ready"
				folders={folders}
				activeFolder="INBOX"
				onRefresh={onRefresh}
				onSelect={onSelect}
			/>,
		);

		expect(screen.getByRole("button", { name: "Inbox" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		await userEvent.click(screen.getByRole("button", { name: "Sent" }));
		await userEvent.click(
			screen.getByRole("button", { name: "Refresh folders" }),
		);
		expect(selected).toEqual(["Sent"]);
		expect(onRefresh).toHaveBeenCalledTimes(1);
	});
});
