import type { MailMessagePage, MailMessageSummary } from "@lan-mail/email-core";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { MouseEventHandler } from "react";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";

export type MessageActionHandler = MouseEventHandler<HTMLButtonElement>;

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

export function MessageListView(props: MessageListViewProps) {
	return (
		<section
			className="island-shell rounded-2xl p-4"
			aria-labelledby="message-list-title"
		>
			<div className="flex items-center justify-between gap-3">
				<h2 id="message-list-title" className="m-0 text-base font-semibold">
					Messages
				</h2>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={props.onRefresh}
					aria-label="Refresh messages"
					title="Refresh messages"
				>
					<RefreshCw className="h-4 w-4" aria-hidden="true" />
				</Button>
			</div>
			<MessageListContent {...props} />
		</section>
	);
}

function MessageListContent(props: MessageListViewProps) {
	if (props.status === "loading") {
		return <Spinner label="Loading messages" className="my-6" />;
	}
	if (props.status === "error") {
		return (
			<div className="mt-5 space-y-3">
				<p className="m-0 text-sm text-[var(--sea-ink-soft)]">
					Messages could not be loaded.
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
	if (props.page.messages.length === 0) {
		return (
			<>
				<p className="mb-0 mt-5 text-sm text-[var(--sea-ink-soft)]">
					No messages on this page.
				</p>
				<MessagePagination {...props} />
			</>
		);
	}

	return (
		<>
			<ul className="m-0 mt-4 list-none divide-y divide-[var(--line)] p-0">
				{props.page.messages.map((message) => (
					<MessageListItem
						key={message.uid}
						message={message}
						isSelected={message.uid === props.selectedUid}
						onSelect={props.onSelect}
					/>
				))}
			</ul>
			<MessagePagination {...props} />
		</>
	);
}

function MessageListItem({
	message,
	isSelected,
	onSelect,
}: {
	message: MailMessageSummary;
	isSelected: boolean;
	onSelect: MessageActionHandler;
}) {
	return (
		<li>
			<Button
				type="button"
				name="uid"
				value={message.uid}
				variant="ghost"
				onClick={onSelect}
				aria-pressed={isSelected}
				className={cn(
					"w-full items-start justify-start rounded-xl px-3 py-3 text-left",
					isSelected && "bg-[var(--link-bg-hover)]",
				)}
			>
				<span className="min-w-0 flex-1">
					<span className="block truncate font-semibold">
						{message.subject || "(No subject)"}
					</span>
					<span className="block truncate text-xs font-normal text-[var(--sea-ink-soft)]">
						{senderName(message)}
					</span>
				</span>
				{message.receivedAt && (
					<time
						dateTime={message.receivedAt}
						className="shrink-0 text-xs font-normal text-[var(--sea-ink-soft)]"
					>
						{new Date(message.receivedAt).toLocaleDateString()}
					</time>
				)}
			</Button>
		</li>
	);
}

function MessagePagination(
	props: Extract<MessageListViewProps, { status: "ready" }>,
) {
	const { page } = props;
	const previousOffset = Math.max(0, page.offset - page.limit);
	const nextOffset = page.offset + page.limit;
	const firstShown = page.messages.length === 0 ? 0 : page.offset + 1;
	const lastShown = page.offset + page.messages.length;

	return (
		<div className="mt-4 flex items-center justify-between gap-3 text-xs text-[var(--sea-ink-soft)]">
			<span>
				{firstShown}–{lastShown} of {page.total}
			</span>
			<div className="flex gap-1">
				<Button
					type="button"
					name="offset"
					value={previousOffset}
					variant="ghost"
					size="icon"
					onClick={props.onPage}
					disabled={page.offset === 0}
					aria-label="Previous messages"
				>
					<ChevronLeft className="h-4 w-4" aria-hidden="true" />
				</Button>
				<Button
					type="button"
					name="offset"
					value={nextOffset}
					variant="ghost"
					size="icon"
					onClick={props.onPage}
					disabled={!page.hasMore}
					aria-label="Next messages"
				>
					<ChevronRight className="h-4 w-4" aria-hidden="true" />
				</Button>
			</div>
		</div>
	);
}

function senderName(message: MailMessageSummary): string {
	const sender = message.from[0];
	return sender?.name ?? sender?.address ?? "Unknown sender";
}
