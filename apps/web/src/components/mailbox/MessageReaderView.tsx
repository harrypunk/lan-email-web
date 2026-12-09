import type { MailMessageDetail } from "@lan-mail/email-core";
import { X } from "lucide-react";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";

export type MessageReaderViewProps =
	| { status: "loading"; onClose: () => void }
	| { status: "error"; onClose: () => void; onRetry: () => void }
	| {
			status: "ready";
			message: MailMessageDetail | null;
			onClose: () => void;
	  };

export function MessageReaderView(props: MessageReaderViewProps) {
	return (
		<article
			className="island-shell rounded-2xl p-4"
			aria-labelledby="message-reader-title"
		>
			<div className="flex items-start justify-between gap-3">
				<h2 id="message-reader-title" className="m-0 text-lg font-semibold">
					{readerTitle(props)}
				</h2>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={props.onClose}
					aria-label="Close message"
					title="Close message"
				>
					<X className="h-4 w-4" aria-hidden="true" />
				</Button>
			</div>
			<MessageReaderContent {...props} />
		</article>
	);
}

function MessageReaderContent(props: MessageReaderViewProps) {
	if (props.status === "loading") {
		return <Spinner label="Loading message" className="my-6" />;
	}
	if (props.status === "error") {
		return (
			<div className="mt-5 space-y-3">
				<p className="m-0 text-sm text-[var(--sea-ink-soft)]">
					The message could not be loaded.
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={props.onRetry}
				>
					Retry
				</Button>
			</div>
		);
	}
	if (props.message === null) {
		return (
			<p className="mb-0 mt-5 text-sm text-[var(--sea-ink-soft)]">
				Select a message to read its plain-text content.
			</p>
		);
	}

	return <MessageDetail message={props.message} />;
}

function MessageDetail({ message }: { message: MailMessageDetail }) {
	const sender = message.from[0];
	const senderName = sender?.name ?? sender?.address ?? "Unknown sender";

	return (
		<>
			<div className="mt-4 text-sm text-[var(--sea-ink-soft)]">
				<address className="not-italic">{senderName}</address>
				{message.receivedAt && (
					<time dateTime={message.receivedAt}>
						{new Date(message.receivedAt).toLocaleString()}
					</time>
				)}
			</div>
			<pre className="mb-0 mt-4 max-h-[60vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4 font-mono text-sm text-[var(--sea-ink)]">
				{message.text}
			</pre>
		</>
	);
}

function readerTitle(props: MessageReaderViewProps): string {
	if (props.status === "ready" && props.message) {
		return props.message.subject || "(No subject)";
	}
	return "Message reader";
}
