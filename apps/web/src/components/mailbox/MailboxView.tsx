import { SquarePen } from "lucide-react";
import { Button } from "#/components/ui/button";
import type { FolderListViewProps } from "./FolderListView";
import { FolderListView } from "./FolderListView";
import type { MessageListViewProps } from "./MessageListView";
import { MessageListView } from "./MessageListView";
import type { MessageReaderViewProps } from "./MessageReaderView";
import { MessageReaderView } from "./MessageReaderView";

export interface MailboxViewProps {
	accountEmail: string;
	folders: FolderListViewProps;
	messages: MessageListViewProps;
	reader: MessageReaderViewProps;
	onCompose: () => void;
}

export function MailboxView({
	accountEmail,
	folders,
	messages,
	reader,
	onCompose,
}: MailboxViewProps) {
	return (
		<section className="space-y-4" aria-label={`Mailbox for ${accountEmail}`}>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="island-kicker m-0 mb-1">Mailbox</p>
					<h1 className="m-0 text-xl font-semibold">{accountEmail}</h1>
				</div>
				<Button type="button" onClick={onCompose}>
					<SquarePen className="h-4 w-4" aria-hidden="true" />
					Compose
				</Button>
			</div>
			<div className="grid gap-4 lg:grid-cols-[240px_minmax(300px,360px)_minmax(0,1fr)]">
				<FolderListView {...folders} />
				<MessageListView {...messages} />
				<MessageReaderView {...reader} />
			</div>
		</section>
	);
}
