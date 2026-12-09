import type { MailMessageDetail } from "@lan-mail/email-core";
import { Mail, X } from "lucide-react";
import type { MessageReaderViewProps } from "#/components/mailbox/MessageReaderView";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";

export interface ReadingPaneProps {
	reader: MessageReaderViewProps;
	readerOpen: boolean;
}

export function ReadingPane({ reader, readerOpen }: ReadingPaneProps) {
	return (
		<article
			aria-label="Message reader"
			className={cn(
				"min-h-0 min-w-0 flex-1 flex-col bg-[var(--bg-base)] lg:flex",
				readerOpen ? "flex" : "hidden",
			)}
		>
			{reader.status === "ready" && reader.message === null ? (
				<EmptyReader />
			) : (
				<>
					<ReaderHeader reader={reader} />
					<div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
						<ReaderContent reader={reader} />
					</div>
				</>
			)}
		</article>
	);
}

function ReaderHeader({ reader }: { reader: MessageReaderViewProps }) {
	const message = reader.status === "ready" ? reader.message : null;
	return (
		<header className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--surface-strong)] px-4 py-4 sm:px-6">
			<div className="min-w-0">
				<h2 className="m-0 break-words text-lg font-semibold leading-6">
					{message?.subject || (message ? "(No subject)" : "Message")}
				</h2>
				{message && <MessageMetadata message={message} />}
			</div>
			<Button
				type="button"
				variant="ghost"
				size="icon"
				onClick={reader.onClose}
				aria-label="Close message"
				title="Close message"
				className="-mr-2 -mt-2"
			>
				<X className="h-4 w-4" aria-hidden="true" />
			</Button>
		</header>
	);
}

function MessageMetadata({ message }: { message: MailMessageDetail }) {
	const sender = message.from[0];
	const name = sender?.name ?? sender?.address ?? "Unknown sender";
	return (
		<div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--sea-ink-soft)]">
			<address className="not-italic">
				<span className="font-semibold text-[var(--sea-ink)]">{name}</span>
				{sender?.name && sender.address && (
					<span> &lt;{sender.address}&gt;</span>
				)}
			</address>
			{message.receivedAt && (
				<time dateTime={message.receivedAt}>
					{new Date(message.receivedAt).toLocaleString()}
				</time>
			)}
		</div>
	);
}

function ReaderContent({ reader }: { reader: MessageReaderViewProps }) {
	if (reader.status === "loading") {
		return <Spinner label="Loading message" className="m-6" />;
	}
	if (reader.status === "error") {
		return (
			<div className="space-y-3 p-4 sm:p-6">
				<p role="alert" className="m-0 text-sm text-[var(--sea-ink-soft)]">
					The message could not be loaded.
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={reader.onRetry}
				>
					Retry
				</Button>
			</div>
		);
	}
	if (reader.message === null) {
		return null;
	}
	return (
		<div className="w-full whitespace-pre-wrap break-words px-4 py-5 font-sans text-sm leading-7 text-[var(--sea-ink)] sm:px-6 sm:py-6">
			{reader.message.text}
		</div>
	);
}

function EmptyReader() {
	return (
		<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-[var(--sea-ink-soft)]">
			<Mail className="h-8 w-8" aria-hidden="true" />
			<p className="m-0 text-sm">Select a message to read.</p>
		</div>
	);
}
