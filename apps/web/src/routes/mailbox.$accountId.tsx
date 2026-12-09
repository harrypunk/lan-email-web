import type {
	MailComposition,
	MailFolder,
	MailMessageDetail,
	MailMessagePage,
} from "@lan-mail/email-core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ComposeFormView } from "#/components/mailbox/ComposeFormView";
import type { FolderActionHandler } from "#/components/mailbox/FolderListView";
import { MailboxView } from "#/components/mailbox/MailboxView";
import type { MessageActionHandler } from "#/components/mailbox/MessageListView";
import { Spinner } from "#/components/ui/spinner";
import { accountsQueryOptions } from "#/lib/accounts";
import {
	foldersQueryOptions,
	messageQueryOptions,
	messagesQueryOptions,
	sendMessage,
} from "#/lib/mailbox";

export const Route = createFileRoute("/mailbox/$accountId")({
	component: function MailboxRoute() {
		const { accountId } = Route.useParams();
		return <MailboxPage key={accountId} accountId={accountId} />;
	},
});

interface QueryState<T> {
	data: T | undefined;
	isPending: boolean;
	isError: boolean;
	refetch: () => Promise<unknown>;
}

export function MailboxPage({ accountId }: { accountId: string }) {
	const queryClient = useQueryClient();
	const accounts = useQuery(accountsQueryOptions());
	const account = accounts.data?.find((item) => item.id === accountId);
	const [folder, setFolder] = useState("INBOX");
	const [offset, setOffset] = useState(0);
	const [selectedUid, setSelectedUid] = useState<number | null>(null);
	const [showCompose, setShowCompose] = useState(false);

	const folders = useQuery({
		...foldersQueryOptions(accountId),
		enabled: account !== undefined,
	});
	const messages = useQuery({
		...messagesQueryOptions(accountId, { folder, offset, limit: 50 }),
		enabled: account !== undefined,
	});
	const message = useQuery({
		...messageQueryOptions(accountId, selectedUid ?? 0, folder),
		enabled: account !== undefined && selectedUid !== null,
	});
	const send = useMutation({
		mutationFn: (input: MailComposition) => sendMessage(accountId, input),
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: ["mailbox", accountId, "messages"],
			});
			setShowCompose(false);
		},
	});

	if (accounts.isPending) {
		return <Spinner label="Loading account" className="m-8" />;
	}
	if (accounts.isError || account === undefined) {
		return <p role="alert">This account is not available.</p>;
	}

	return (
		<main className="page-wrap space-y-4 px-4 py-8">
			<MailboxView
				accountEmail={account.email}
				folders={folderProps(folders, {
					activeFolder: folder,
					onRefresh: () => void folders.refetch(),
					onSelect: (event) => {
						setFolder(event.currentTarget.value);
						setOffset(0);
						setSelectedUid(null);
					},
				})}
				messages={messageListProps(messages, {
					selectedUid,
					onRefresh: () => void messages.refetch(),
					onSelect: (event) =>
						setSelectedUid(Number(event.currentTarget.value)),
					onPage: (event) => {
						setOffset(Number(event.currentTarget.value));
						setSelectedUid(null);
					},
				})}
				reader={readerProps(message, {
					selectedUid,
					onClose: () => setSelectedUid(null),
					onRetry: () => void message.refetch(),
				})}
				onCompose={() => setShowCompose(true)}
			/>
			{showCompose && (
				<ComposeFormView
					status={send.isPending ? "sending" : send.isError ? "error" : "ready"}
					onSubmit={(input) => send.mutate(input)}
					onCancel={() => setShowCompose(false)}
				/>
			)}
		</main>
	);
}

function folderProps(
	query: QueryState<readonly MailFolder[]>,
	actions: {
		activeFolder: string;
		onRefresh: () => void;
		onSelect: FolderActionHandler;
	},
) {
	if (query.isPending) {
		return { status: "loading" as const, onRefresh: actions.onRefresh };
	}
	if (query.isError) {
		return { status: "error" as const, onRefresh: actions.onRefresh };
	}
	if (query.data === undefined) {
		return { status: "loading" as const, onRefresh: actions.onRefresh };
	}
	return {
		status: "ready" as const,
		folders: query.data,
		...actions,
	};
}

function messageListProps(
	query: QueryState<MailMessagePage>,
	actions: {
		selectedUid: number | null;
		onRefresh: () => void;
		onSelect: MessageActionHandler;
		onPage: MessageActionHandler;
	},
) {
	if (query.isPending) {
		return { status: "loading" as const, onRefresh: actions.onRefresh };
	}
	if (query.isError) {
		return { status: "error" as const, onRefresh: actions.onRefresh };
	}
	if (query.data === undefined) {
		return { status: "loading" as const, onRefresh: actions.onRefresh };
	}
	return {
		status: "ready" as const,
		page: query.data,
		...actions,
	};
}

function readerProps(
	query: QueryState<MailMessageDetail | null>,
	actions: {
		selectedUid: number | null;
		onClose: () => void;
		onRetry: () => void;
	},
) {
	if (actions.selectedUid === null) {
		return {
			status: "ready" as const,
			message: null,
			onClose: actions.onClose,
		};
	}
	if (query.isPending) {
		return { status: "loading" as const, onClose: actions.onClose };
	}
	if (query.isError) {
		return {
			status: "error" as const,
			onClose: actions.onClose,
			onRetry: actions.onRetry,
		};
	}
	if (query.data === undefined) {
		return { status: "loading" as const, onClose: actions.onClose };
	}
	return {
		status: "ready" as const,
		message: query.data,
		onClose: actions.onClose,
	};
}
