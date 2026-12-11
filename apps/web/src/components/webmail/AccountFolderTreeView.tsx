import type { MailAccount, MailFolder } from "@lan-mail/email-core";
import {
	Archive,
	ChevronRight,
	Folder,
	Inbox,
	Send,
	Trash2,
} from "lucide-react";
import { useId } from "react";
import { Button } from "#/components/ui/button";
import { RefreshButton } from "#/components/ui/refresh-button";
import { RetryButton } from "#/components/ui/retry-button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";

export type AccountFoldersState =
	| { status: "loading" }
	| { status: "error" }
	| { status: "ready"; folders: readonly MailFolder[] };

export interface AccountFolderSection {
	account: MailAccount;
	expanded: boolean;
	folders: AccountFoldersState;
	onRefresh: () => void;
}

export interface AccountFolderTreeViewProps {
	sections: readonly AccountFolderSection[];
	activeFolder: { accountId: string; folderPath: string } | null;
	onToggleAccount: (accountId: string) => void;
}

const folderIcons = new Map<string, typeof Folder>([
	["\\Inbox", Inbox],
	["\\Sent", Send],
	["\\Archive", Archive],
	["\\Trash", Trash2],
]);

export function AccountFolderTreeView({
	sections,
	activeFolder,
	onToggleAccount,
}: AccountFolderTreeViewProps) {
	return (
		<nav
			aria-label="Email accounts"
			className="min-h-0 min-w-0 flex-1 overflow-y-auto"
		>
			{sections.map((section) => (
				<AccountFolderSectionView
					key={section.account.id}
					section={section}
					activeFolder={activeFolder}
					onToggleAccount={onToggleAccount}
				/>
			))}
		</nav>
	);
}

function AccountFolderSectionView({
	section,
	activeFolder,
	onToggleAccount,
}: {
	section: AccountFolderSection;
	activeFolder: AccountFolderTreeViewProps["activeFolder"];
	onToggleAccount: AccountFolderTreeViewProps["onToggleAccount"];
}) {
	const contentId = useId();
	const { account, expanded, folders, onRefresh } = section;
	return (
		<section
			aria-label={account.email}
			className="min-w-0 border-b border-[var(--line)] py-1"
		>
			<div className="flex min-w-0 items-center gap-1">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					onClick={() => onToggleAccount(account.id)}
					aria-expanded={expanded}
					aria-controls={contentId}
					className="min-w-0 flex-1 justify-start"
					title={account.email}
				>
					<ChevronRight
						className={cn(
							"h-4 w-4 shrink-0 transition-transform",
							expanded && "rotate-90",
						)}
						aria-hidden="true"
					/>
					<span className="truncate">{account.email}</span>
				</Button>
				<RefreshButton
					label={`Refresh folders for ${account.email}`}
					onRefresh={onRefresh}
					disabled={folders.status === "loading"}
				/>
			</div>
			{expanded && (
				<div id={contentId}>
					<AccountFolders
						account={account}
						folders={folders}
						activeFolder={activeFolder}
						onRefresh={onRefresh}
					/>
				</div>
			)}
		</section>
	);
}

function AccountFolders({
	account,
	folders,
	activeFolder,
	onRefresh,
}: {
	account: MailAccount;
	folders: AccountFoldersState;
	activeFolder: AccountFolderTreeViewProps["activeFolder"];
	onRefresh: () => void;
}) {
	if (folders.status === "loading") {
		return (
			<Spinner label={`Loading folders for ${account.email}`} className="m-3" />
		);
	}
	if (folders.status === "error") {
		return (
			<div className="space-y-2 px-3 pb-3">
				<p className="m-0 text-xs text-[var(--sea-ink-soft)]">
					Folders unavailable.
				</p>
				<RetryButton onRetry={onRefresh}>Try again</RetryButton>
			</div>
		);
	}
	if (folders.folders.length === 0) {
		return (
			<p className="m-0 px-3 pb-3 text-xs text-[var(--sea-ink-soft)]">
				No folders.
			</p>
		);
	}

	return (
		<ul className="m-0 list-none space-y-0.5 px-2 pb-2">
			{folders.folders.map((folder) => {
				const Icon = folderIcons.get(folder.specialUse ?? "") ?? Folder;
				const isActive =
					activeFolder?.accountId === account.id &&
					activeFolder.folderPath === folder.path;
				return (
					<li key={folder.path} className="min-w-0">
						<a
							href={mailboxFolderHref(account.id, folder.path)}
							data-storybook-navigation="folder"
							aria-current={isActive ? "page" : undefined}
							title={folder.name}
							className={cn(
								"flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm text-[var(--sea-ink-soft)] no-underline hover:bg-[var(--link-bg-hover)]",
								isActive &&
									"bg-[var(--link-bg-hover)] font-semibold text-[var(--sea-ink)]",
							)}
						>
							<Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
							<span className="truncate">{folder.name}</span>
						</a>
					</li>
				);
			})}
		</ul>
	);
}

export function mailboxFolderHref(
	accountId: string,
	folderPath: string,
): string {
	const search = new URLSearchParams({
		account: accountId,
		folder: folderPath,
	});
	return `/mailbox?${search}`;
}
