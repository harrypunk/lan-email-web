import type { FolderListViewProps } from "#/components/mailbox/FolderListView";
import type { MessageListViewProps } from "#/components/mailbox/MessageListView";
import type { MessageReaderViewProps } from "#/components/mailbox/MessageReaderView";
import { FolderRailView } from "./FolderRailView";
import { MessageListPane } from "./MessageListPane";
import { ReadingPane } from "./ReadingPane";

export interface WebmailViewProps {
	accountEmail: string;
	folders: FolderListViewProps;
	messages: MessageListViewProps;
	reader: MessageReaderViewProps;
	onCompose: () => void;
}

export function WebmailView({
	accountEmail,
	folders,
	messages,
	reader,
	onCompose,
}: WebmailViewProps) {
	const readerOpen = reader.status !== "ready" || reader.message !== null;
	return (
		<section
			aria-label={`Webmail for ${accountEmail}`}
			className="flex h-dvh w-full min-w-0 flex-col overflow-hidden"
		>
			<div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
				<FolderRailView
					accountEmail={accountEmail}
					folders={folders}
					onCompose={onCompose}
					readerOpen={readerOpen}
				/>
				<MessageListPane
					messages={messages}
					folderName={folderName(folders, messages)}
					readerOpen={readerOpen}
				/>
				<ReadingPane reader={reader} readerOpen={readerOpen} />
			</div>
		</section>
	);
}

function folderName(
	folders: FolderListViewProps,
	messages: MessageListViewProps,
): string {
	if (folders.status === "ready") {
		const active = folders.folders.find(
			(folder) => folder.path === folders.activeFolder,
		);
		if (active) {
			return active.name;
		}
	}
	if (messages.status === "ready") {
		return messages.page.folder;
	}
	return "Messages";
}
