import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { FolderRailView } from "#/components/webmail/FolderRailView";
import type {
	FolderActionHandler,
	FolderListViewProps,
} from "#/components/webmail/webmail-model";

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

function renderFolders(props: FolderListViewProps) {
	return render(
		<FolderRailView
			accountEmail="person@example.test"
			folders={props}
			onCompose={() => {}}
			readerOpen={false}
		/>,
	);
}

describe("FolderRailView", () => {
	test("announces loading", () => {
		renderFolders({ status: "loading", onRefresh: () => {} });
		expect(screen.getByRole("status")).toHaveTextContent("Loading folders");
	});

	test("invokes refresh after an error", async () => {
		const onRefresh = vi.fn();
		renderFolders({ status: "error", onRefresh });

		await userEvent.click(screen.getByRole("button", { name: "Try again" }));
		expect(onRefresh).toHaveBeenCalledTimes(1);
	});

	test("renders an empty folder state", () => {
		renderFolders({
			status: "ready",
			folders: [],
			activeFolder: null,
			onRefresh: () => {},
			onSelect: () => {},
		});
		expect(screen.getByText("No folders.")).toBeInTheDocument();
	});

	test("emits folder selection and refresh actions", async () => {
		const selected: string[] = [];
		const onSelect: FolderActionHandler = (event) => {
			selected.push(event.currentTarget.value);
		};
		const onRefresh = vi.fn();
		renderFolders({
			status: "ready",
			folders,
			activeFolder: "INBOX",
			onRefresh,
			onSelect,
		});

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
