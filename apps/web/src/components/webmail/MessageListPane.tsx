import type { MailMessageSummary } from "@lan-mail/email-core";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import type { MessageListViewProps } from "#/components/mailbox/MessageListView";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";

export interface MessageListPaneProps {
	messages: MessageListViewProps;
	folderName: string;
	readerOpen: boolean;
}

export function MessageListPane({
	messages,
	folderName,
	readerOpen,
}: MessageListPaneProps) {
	return (
		<section
			aria-label="Message list"
			className={cn(
				"min-h-0 min-w-0 flex-1 flex-col border-[var(--line)] bg-[var(--surface-strong)] lg:flex lg:w-80 lg:flex-none lg:border-r xl:w-96",
				readerOpen ? "hidden" : "flex",
			)}
		>
			<div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] px-4">
				<h2 className="m-0 truncate text-base font-semibold">{folderName}</h2>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={messages.onRefresh}
					aria-label="Refresh messages"
					title="Refresh messages"
				>
					<RefreshCw className="h-4 w-4" aria-hidden="true" />
				</Button>
			</div>
			<div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
				<MessageListContent messages={messages} />
			</div>
			{messages.status === "ready" && <MessagePagination messages={messages} />}
		</section>
	);
}

function MessageListContent({ messages }: { messages: MessageListViewProps }) {
	if (messages.status === "loading") {
		return <Spinner label="Loading messages" className="m-6" />;
	}
	if (messages.status === "error") {
		return (
			<div className="space-y-3 p-4">
				<p className="m-0 text-sm text-[var(--sea-ink-soft)]">
					Messages unavailable.
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={messages.onRefresh}
				>
					Try again
				</Button>
			</div>
		);
	}
	if (messages.page.messages.length === 0) {
		return (
			<p className="m-0 p-4 text-sm text-[var(--sea-ink-soft)]">No messages.</p>
		);
	}

	return (
		<ul className="m-0 list-none p-0">
			{messages.page.messages.map((message) => (
				<MessageListItem
					key={message.uid}
					message={message}
					isSelected={message.uid === messages.selectedUid}
					onSelect={messages.onSelect}
				/>
			))}
		</ul>
	);
}

function MessageListItem({
	message,
	isSelected,
	onSelect,
}: {
	message: MailMessageSummary;
	isSelected: boolean;
	onSelect: Extract<MessageListViewProps, { status: "ready" }>["onSelect"];
}) {
	const isUnread = !message.flags.includes("\\Seen");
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
					"w-full flex-col items-stretch justify-start gap-1 rounded-none border-b border-[var(--line)] px-4 py-3 text-left",
					isSelected && "bg-[var(--link-bg-hover)]",
					isUnread &&
						!isSelected &&
						"bg-[color-mix(in_oklab,var(--lagoon)_7%,transparent)]",
				)}
			>
				<span className="flex min-w-0 items-center gap-2">
					<span
						className={cn(
							"min-w-0 flex-1 truncate text-sm",
							isUnread ? "font-bold" : "font-medium",
						)}
						title={senderName(message)}
					>
						{senderName(message)}
					</span>
					{message.receivedAt && (
						<time
							dateTime={message.receivedAt}
							className="shrink-0 text-xs font-normal text-[var(--sea-ink-soft)]"
						>
							{new Date(message.receivedAt).toLocaleDateString()}
						</time>
					)}
				</span>
				<span
					className={cn(
						"block truncate text-sm",
						isUnread
							? "font-semibold"
							: "font-normal text-[var(--sea-ink-soft)]",
					)}
					title={message.subject || "(No subject)"}
				>
					{message.subject || "(No subject)"}
				</span>
			</Button>
		</li>
	);
}

function MessagePagination({
	messages,
}: {
	messages: Extract<MessageListViewProps, { status: "ready" }>;
}) {
	const { page } = messages;
	const previousOffset = Math.max(0, page.offset - page.limit);
	const nextOffset = page.offset + page.limit;
	const firstShown = page.messages.length === 0 ? 0 : page.offset + 1;
	const lastShown = page.offset + page.messages.length;

	return (
		<div className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-[var(--line)] px-3 text-xs text-[var(--sea-ink-soft)]">
			<span>
				{firstShown}–{lastShown} of {page.total}
			</span>
			<div className="flex gap-1">
				<PageButton
					label="Previous messages"
					offset={previousOffset}
					disabled={page.offset === 0}
					onPage={messages.onPage}
				>
					<ChevronLeft className="h-4 w-4" aria-hidden="true" />
				</PageButton>
				<PageButton
					label="Next messages"
					offset={nextOffset}
					disabled={!page.hasMore}
					onPage={messages.onPage}
				>
					<ChevronRight className="h-4 w-4" aria-hidden="true" />
				</PageButton>
			</div>
		</div>
	);
}

function PageButton({
	label,
	offset,
	disabled,
	onPage,
	children,
}: {
	label: string;
	offset: number;
	disabled: boolean;
	onPage: Extract<MessageListViewProps, { status: "ready" }>["onPage"];
	children: ReactNode;
}) {
	return (
		<Button
			type="button"
			name="offset"
			value={offset}
			variant="ghost"
			size="icon"
			onClick={onPage}
			disabled={disabled}
			aria-label={label}
			title={label}
		>
			{children}
		</Button>
	);
}

function senderName(message: MailMessageSummary): string {
	const sender = message.from[0];
	return sender?.name ?? sender?.address ?? "Unknown sender";
}
