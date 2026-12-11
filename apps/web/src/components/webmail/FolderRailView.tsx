import { SquarePen } from "lucide-react";
import { Button } from "#/components/ui/button";
import { cn } from "#/lib/utils";
import type { AccountFolderTreeViewProps } from "./AccountFolderTreeView";
import { AccountFolderTreeView } from "./AccountFolderTreeView";

export interface FolderRailViewProps extends AccountFolderTreeViewProps {
	onCompose: () => void;
	readerOpen: boolean;
}

export function FolderRailView({
	sections,
	activeFolder,
	onToggleAccount,
	onCompose,
	readerOpen,
}: FolderRailViewProps) {
	return (
		<aside
			aria-label="Accounts and folders"
			className={cn(
				"min-w-0 shrink-0 flex-col border-b border-[var(--line)] bg-[var(--surface)] lg:flex lg:h-full lg:w-64 lg:border-b-0 lg:border-r xl:w-72",
				readerOpen ? "hidden" : "flex",
			)}
		>
			<div className="p-3">
				<Button type="button" onClick={onCompose} className="w-full">
					<SquarePen className="h-4 w-4" aria-hidden="true" />
					Compose
				</Button>
			</div>
			<AccountFolderTreeView
				sections={sections}
				activeFolder={activeFolder}
				onToggleAccount={onToggleAccount}
			/>
		</aside>
	);
}
