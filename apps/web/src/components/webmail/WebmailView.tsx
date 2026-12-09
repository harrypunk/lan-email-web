import type { ComposeFormViewProps } from "./ComposeFormView";
import { ComposeFormView } from "./ComposeFormView";
import { FolderRailView } from "./FolderRailView";
import { MessageListPane } from "./MessageListPane";
import { ReadingPane } from "./ReadingPane";
import type {
	FolderListViewProps,
	MessageListViewProps,
	MessageReaderViewProps,
} from "./webmail-model";

export interface WebmailViewProps {
	accountEmail: string;
	folders: FolderListViewProps;
	messages: MessageListViewProps;
	reader: MessageReaderViewProps;
	onCompose: () => void;
	compose?: ComposeFormViewProps;
}

export function WebmailView({
	accountEmail,
	folders,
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
			aria-label={`Webmail for ${accountEmail}`}
			className="flex h-full w-full min-w-0 flex-col overflow-hidden"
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
