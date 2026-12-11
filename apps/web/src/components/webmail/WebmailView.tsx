import type { AccountFolderTreeViewProps } from "./AccountFolderTreeView";
import type { ComposeFormViewProps } from "./ComposeFormView";
import { ComposeFormView } from "./ComposeFormView";
import { FolderRailView } from "./FolderRailView";
import { MessageListPane } from "./MessageListPane";
import { ReadingPane } from "./ReadingPane";
import type {
	MessageListViewProps,
	MessageReaderViewProps,
} from "./webmail-model";

export interface WebmailViewProps {
	sections: AccountFolderTreeViewProps["sections"];
	activeFolder: AccountFolderTreeViewProps["activeFolder"];
	onToggleAccount: AccountFolderTreeViewProps["onToggleAccount"];
	messages: MessageListViewProps;
	reader: MessageReaderViewProps;
	onCompose: () => void;
	compose?: ComposeFormViewProps;
}

export function WebmailView({
	sections,
	activeFolder,
	onToggleAccount,
	messages,
	reader,
	onCompose,
	compose,
}: WebmailViewProps) {
	const readerOpen =
		compose !== undefined ||
		reader.status !== "ready" ||
		reader.message !== null;
	return (
		<section
			aria-label="Webmail workspace"
			className="flex h-full w-full min-w-0 flex-col overflow-hidden"
		>
			<div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
				<FolderRailView
					sections={sections}
					activeFolder={activeFolder}
					onToggleAccount={onToggleAccount}
					onCompose={onCompose}
					readerOpen={readerOpen}
				/>
				<MessageListPane
					messages={messages}
					folderName={folderName(sections, activeFolder, messages)}
					readerOpen={readerOpen}
				/>
				{compose === undefined ? (
					<ReadingPane reader={reader} readerOpen={readerOpen} />
				) : (
					<section
						aria-label="Compose message"
						className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-[var(--bg-base)]"
					>
						<ComposeFormView
							{...compose}
							className="min-h-full rounded-none border-0 bg-none shadow-none backdrop-blur-none sm:p-6"
						/>
					</section>
				)}
			</div>
		</section>
	);
}

function folderName(
	sections: AccountFolderTreeViewProps["sections"],
	activeFolder: AccountFolderTreeViewProps["activeFolder"],
	messages: MessageListViewProps,
): string {
	if (activeFolder) {
		const account = sections.find(
			(section) => section.account.id === activeFolder.accountId,
		);
		if (account?.folders.status === "ready") {
			const folder = account.folders.folders.find(
				(folder) => folder.path === activeFolder.folderPath,
			);
			if (folder) {
				return folder.name;
			}
		}
		return activeFolder.folderPath;
	}
	if (messages.status === "ready") {
		return messages.page.folder;
	}
	return "Messages";
}
