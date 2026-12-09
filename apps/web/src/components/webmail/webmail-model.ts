import type {
	MailFolder,
	MailMessageDetail,
	MailMessagePage,
} from "@lan-mail/email-core";
import type { MouseEventHandler } from "react";

export type FolderActionHandler = MouseEventHandler<HTMLButtonElement>;
export type MessageActionHandler = MouseEventHandler<HTMLButtonElement>;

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

export type MessageListViewProps =
	| { status: "loading"; onRefresh: () => void }
	| { status: "error"; onRefresh: () => void }
	| {
			status: "ready";
			page: MailMessagePage;
			selectedUid: number | null;
			onRefresh: () => void;
			onSelect: MessageActionHandler;
			onPage: MessageActionHandler;
	  };

export type MessageReaderViewProps =
	| { status: "loading"; onClose: () => void }
	| { status: "error"; onClose: () => void; onRetry: () => void }
	| {
			status: "ready";
			message: MailMessageDetail | null;
			onClose: () => void;
	  };
