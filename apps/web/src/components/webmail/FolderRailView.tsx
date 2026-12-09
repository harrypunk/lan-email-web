import {
	Archive,
	Folder,
	Inbox,
	RefreshCw,
	Send,
	SquarePen,
	Trash2,
} from "lucide-react";
import type { FolderListViewProps } from "#/components/mailbox/FolderListView";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";

export interface FolderRailViewProps {
	accountEmail: string;
	folders: FolderListViewProps;
	onCompose: () => void;
	readerOpen: boolean;
}

const folderIcons = new Map<string, typeof Folder>([
	["\\Inbox", Inbox],
	["\\Sent", Send],
	["\\Archive", Archive],
	["\\Trash", Trash2],
]);

export function FolderRailView({
	accountEmail,
	folders,
	onCompose,
	readerOpen,
}: FolderRailViewProps) {
	return (
		<aside
			aria-label={`Account ${accountEmail}`}
			className={cn(
				"min-w-0 shrink-0 flex-col border-b border-[var(--line)] bg-[var(--surface)] lg:flex lg:h-full lg:w-56 lg:border-b-0 lg:border-r xl:w-64",
				readerOpen ? "hidden" : "flex",
			)}
		>
			<div className="flex items-center gap-2 px-4 pb-2 pt-3 lg:px-4 lg:py-5">
				<span
					className="min-w-0 flex-1 truncate text-sm font-semibold"
					title={accountEmail}
				>
					{accountEmail}
				</span>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={folders.onRefresh}
					aria-label="Refresh folders"
					title="Refresh folders"
				>
					<RefreshCw className="h-4 w-4" aria-hidden="true" />
				</Button>
			</div>
			<Button
				type="button"
				onClick={onCompose}
				className="mx-4 mb-2 self-stretch lg:mb-4"
			>
				<SquarePen className="h-4 w-4" aria-hidden="true" />
				Compose
			</Button>
			<nav
				aria-label="Mail folders"
				className="min-h-0 lg:flex lg:flex-1 lg:flex-col"
			>
				<FolderRailContent folders={folders} />
			</nav>
		</aside>
	);
}

function FolderRailContent({ folders }: { folders: FolderListViewProps }) {
	if (folders.status === "loading") {
		return <Spinner label="Loading folders" className="mx-4 my-3" />;
	}
	if (folders.status === "error") {
		return (
			<div className="flex items-center gap-3 px-4 py-2 lg:items-start lg:flex-col">
				<p className="m-0 text-sm text-[var(--sea-ink-soft)]">
					Folders unavailable.
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={folders.onRefresh}
				>
					Try again
				</Button>
			</div>
		);
	}
	if (folders.folders.length === 0) {
		return (
			<p className="m-0 px-4 py-3 text-sm text-[var(--sea-ink-soft)]">
				No folders.
			</p>
		);
	}

	return (
		<ul className="m-0 flex list-none gap-1 overflow-x-auto p-2 lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto">
			{folders.folders.map((folder) => {
				const Icon = folderIcons.get(folder.specialUse ?? "") ?? Folder;
				const isActive = folder.path === folders.activeFolder;
				return (
					<li key={folder.path} className="shrink-0 lg:shrink">
						<Button
							type="button"
							name="folderPath"
							value={folder.path}
							variant="ghost"
							size="sm"
							onClick={folders.onSelect}
							aria-pressed={isActive}
							className={cn(
								"w-auto justify-start lg:w-full",
								isActive && "bg-[var(--link-bg-hover)]",
							)}
						>
							<Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
							<span className="truncate">{folder.name}</span>
						</Button>
					</li>
				);
			})}
		</ul>
	);
}
