import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import type { AccountFoldersState } from "#/components/webmail/AccountFolderTreeView";
import { FolderRailView } from "#/components/webmail/FolderRailView";
import { MemoryRouter } from "../router";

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

type FolderFixture = AccountFoldersState & {
	activeFolder?: string | null;
	onRefresh?: () => void;
};

function renderFolders({
	activeFolder = null,
	onRefresh = () => {},
	...folders
}: FolderFixture) {
	return render(
		<MemoryRouter>
			<FolderRailView
				sections={[
					{
						account: {
							id: "account-1",
							userId: "user-1",
							email: "person@example.test",
						},
						expanded: true,
						folders,
						onRefresh,
					},
				]}
				activeFolder={
					activeFolder
						? { accountId: "account-1", folderPath: activeFolder }
						: null
				}
				onToggleAccount={() => {}}
				onCompose={() => {}}
				readerOpen={false}
			/>
		</MemoryRouter>,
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
		});
		expect(screen.getByText("No folders.")).toBeInTheDocument();
	});

	test("exposes active folder links and refresh actions", async () => {
		const onRefresh = vi.fn();
		renderFolders({
			status: "ready",
			folders,
			activeFolder: "INBOX",
			onRefresh,
		});

		expect(screen.getByRole("link", { name: "Inbox" })).toHaveAttribute(
			"aria-current",
			"page",
		);
		expect(screen.getByRole("link", { name: "Sent" })).toHaveAttribute(
			"href",
			"/mailbox?account=account-1&folder=Sent",
		);
		await userEvent.click(
			screen.getByRole("button", {
				name: "Refresh folders for person@example.test",
			}),
		);
		expect(onRefresh).toHaveBeenCalledTimes(1);
	});
});
