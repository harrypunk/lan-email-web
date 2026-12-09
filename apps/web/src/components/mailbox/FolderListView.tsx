import type { MailFolder } from "@lan-mail/email-core";
import { Archive, Folder, Inbox, RefreshCw, Send, Trash2 } from "lucide-react";
import type { MouseEventHandler } from "react";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";

export type FolderActionHandler = MouseEventHandler<HTMLButtonElement>;

export type FolderListViewProps =
	| { status: "loading"; onRefresh: () => void }
	| { status: "error"; onRefresh: () => void }
	| {
			status: "ready";
			folders: readonly MailFolder[];
			activeFolder: string | null;
			onRefresh: () => void;
			onSelect: FolderActionHandler;
	  };

const folderIcons = new Map<string, typeof Folder>([
	["\\Inbox", Inbox],
	["\\Sent", Send],
	["\\Archive", Archive],
	["\\Trash", Trash2],
]);

export function FolderListView(props: FolderListViewProps) {
	return (
		<section
			className="island-shell rounded-2xl p-4"
			aria-labelledby="folder-list-title"
		>
			<div className="flex items-center justify-between gap-3">
				<h2 id="folder-list-title" className="m-0 text-base font-semibold">
					Folders
				</h2>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={props.onRefresh}
					aria-label="Refresh folders"
					title="Refresh folders"
				>
					<RefreshCw className="h-4 w-4" aria-hidden="true" />
				</Button>
			</div>
			<FolderListContent {...props} />
		</section>
	);
}

function FolderListContent(props: FolderListViewProps) {
	if (props.status === "loading") {
		return <Spinner label="Loading folders" className="my-6" />;
	}
	if (props.status === "error") {
		return (
			<div className="mt-5 space-y-3">
				<p className="m-0 text-sm text-[var(--sea-ink-soft)]">
					Folders could not be loaded.
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={props.onRefresh}
				>
					Try again
				</Button>
			</div>
		);
	}
	if (props.folders.length === 0) {
		return (
			<p className="mb-0 mt-5 text-sm text-[var(--sea-ink-soft)]">
				No folders are available for this account.
			</p>
		);
	}

	return (
		<ul className="m-0 mt-4 list-none space-y-1 p-0">
			{props.folders.map((folder) => (
				<FolderListItem
					key={folder.path}
					folder={folder}
					isActive={folder.path === props.activeFolder}
					onSelect={props.onSelect}
				/>
			))}
		</ul>
	);
}

function FolderListItem({
	folder,
	isActive,
	onSelect,
}: {
	folder: MailFolder;
	isActive: boolean;
	onSelect: FolderActionHandler;
}) {
	const Icon = folderIcons.get(folder.specialUse ?? "") ?? Folder;

	return (
		<li>
			<Button
				type="button"
				name="folderPath"
				value={folder.path}
				variant="ghost"
				size="sm"
				onClick={onSelect}
				aria-pressed={isActive}
				className={cn(
					"w-full justify-start",
					isActive && "bg-[var(--link-bg-hover)]",
				)}
			>
				<Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
				<span className="truncate">{folder.name}</span>
			</Button>
		</li>
	);
}
