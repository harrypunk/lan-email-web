import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import type {
	AccountFolderSection,
	AccountFolderTreeViewProps,
} from "#/components/webmail/AccountFolderTreeView";
import {
	AccountFolderTreeView,
	mailboxFolderHref,
} from "#/components/webmail/AccountFolderTreeView";

const personal = {
	id: "account-1",
	userId: "user-1",
	email: "personal@example.test",
};
const work = { id: "account-2", userId: "user-1", email: "work@example.test" };
const inbox = {
	path: "INBOX",
	name: "Inbox",
	delimiter: "/",
	subscribed: true,
	specialUse: "\\Inbox",
};

function section(
	account: typeof personal,
	overrides: Partial<AccountFolderSection> = {},
): AccountFolderSection {
	return {
		account,
		expanded: true,
		folders: { status: "ready", folders: [inbox] },
		onRefresh: () => {},
		...overrides,
	};
}

function renderTree(
	sections: AccountFolderSection[],
	overrides: Partial<AccountFolderTreeViewProps> = {},
) {
	return render(
		<AccountFolderTreeView
			sections={sections}
			activeFolder={{ accountId: personal.id, folderPath: "INBOX" }}
			onToggleAccount={() => {}}
			{...overrides}
		/>,
	);
}

describe("AccountFolderTreeView", () => {
	test("shows independent account sections and an active nested folder link", () => {
		renderTree([section(personal), section(work, { expanded: false })]);

		const personalSection = screen.getByRole("region", {
			name: personal.email,
		});
		const workSection = screen.getByRole("region", { name: work.email });
		expect(
			within(personalSection).getByRole("button", { name: personal.email }),
		).toHaveAttribute("aria-expanded", "true");
		expect(
			within(workSection).getByRole("button", { name: work.email }),
		).toHaveAttribute("aria-expanded", "false");
		const active = within(personalSection).getByRole("link", { name: "Inbox" });
		expect(active).toHaveAttribute(
			"href",
			"/mailbox?account=account-1&folder=INBOX",
		);
		expect(active).toHaveAttribute("aria-current", "page");
		expect(within(workSection).queryByRole("link")).toBeNull();
	});

	test("emits only the toggled account ID", async () => {
		const onToggleAccount = vi.fn();
		renderTree([section(personal), section(work)], { onToggleAccount });

		await userEvent.click(screen.getByRole("button", { name: work.email }));
		await userEvent.click(screen.getByRole("button", { name: personal.email }));
		expect(onToggleAccount).toHaveBeenNthCalledWith(1, work.id);
		expect(onToggleAccount).toHaveBeenNthCalledWith(2, personal.id);
	});

	test("keeps one provider failure isolated from another account", async () => {
		const onPersonalRefresh = vi.fn();
		const onWorkRefresh = vi.fn();
		renderTree([
			section(personal, {
				folders: { status: "error" },
				onRefresh: onPersonalRefresh,
			}),
			section(work, { onRefresh: onWorkRefresh }),
		]);

		const personalSection = screen.getByRole("region", {
			name: personal.email,
		});
		const workSection = screen.getByRole("region", { name: work.email });
		expect(
			within(personalSection).getByText("Folders unavailable."),
		).toBeInTheDocument();
		expect(
			within(workSection).getByRole("link", { name: "Inbox" }),
		).toBeInTheDocument();

		await userEvent.click(
			within(personalSection).getByRole("button", { name: "Try again" }),
		);
		expect(onPersonalRefresh).toHaveBeenCalledTimes(1);
		expect(onWorkRefresh).not.toHaveBeenCalled();
	});

	test("exposes loading state and disables that account's refresh", () => {
		renderTree([section(personal, { folders: { status: "loading" } })]);

		expect(screen.getByRole("status")).toHaveTextContent(
			`Loading folders for ${personal.email}`,
		);
		expect(
			screen.getByRole("button", {
				name: `Refresh folders for ${personal.email}`,
			}),
		).toBeDisabled();
	});

	test("encodes account and folder in folder destinations", () => {
		expect(mailboxFolderHref("account 1", "INBOX/Team A")).toBe(
			"/mailbox?account=account+1&folder=INBOX%2FTeam+A",
		);
	});
});
