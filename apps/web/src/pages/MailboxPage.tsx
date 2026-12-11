import type {
	MailAccount,
	MailComposition,
	MailFolder,
	MailMessageDetail,
	MailMessagePage,
} from "@lan-mail/email-core";
import {
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { Navigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { Spinner } from "#/components/ui/spinner";
import type {
	AccountFolderSection,
	AccountFoldersState,
} from "#/components/webmail/AccountFolderTreeView";
import { WebmailView } from "#/components/webmail/WebmailView";
import type {
	MessageActionHandler,
	MessageListViewProps,
	MessageReaderViewProps,
} from "#/components/webmail/webmail-model";
import { accountsQueryOptions } from "#/lib/accounts";
import {
	foldersQueryOptions,
	messageQueryOptions,
	messagesQueryOptions,
	sendMessage,
} from "#/lib/mailbox";
import { validateMailboxSearch } from "#/lib/mailbox-search";

interface QueryState<T> {
	data: T | undefined;
	isPending: boolean;
	isError: boolean;
	refetch: () => Promise<unknown>;
}

interface QueryMatchers<T, R> {
	pending: () => R;
	error: () => R;
	success: (data: T) => R;
}

interface FolderSelection {
	accountId: string;
	folder: string;
}

interface ReaderSelection extends FolderSelection {
	uid: number;
}

interface SendVariables {
	accountId: string;
	composition: MailComposition;
}

export function MailboxPage() {
	const accounts = useQuery(accountsQueryOptions());
	return matchQuery(accounts, {
		pending: () => <Spinner label="Loading accounts" className="m-8" />,
		error: () => <p role="alert">Accounts are not available.</p>,
		success: (accountList) => <AccountMailbox accountList={accountList} />,
	});
}

function AccountMailbox({
	accountList,
}: {
	accountList: readonly MailAccount[];
}) {
	const search = validateMailboxSearch(
		useRouterState({ select: (state) => state.location.search }),
	);
	if (accountList.length === 0) {
		return <Navigate to="/accounts" replace />;
	}
	const account = selectAccount(accountList, search.account);
	return account ? (
		<SelectedMailbox
			account={account}
			accountList={accountList}
			folder={search.folder ?? "INBOX"}
		/>
	) : (
		<p role="alert">This account is not available.</p>
	);
}

function SelectedMailbox({
	account,
	accountList,
	folder,
}: {
	account: MailAccount;
	accountList: readonly MailAccount[];
	folder: string;
}) {
	const queryClient = useQueryClient();
	const accountId = account.id;
	const [expandedAccountIds, setExpandedAccountIds] = useState<
		readonly string[]
	>([]);
	const expandedIds = expandedAccountIds.filter((id) =>
		accountList.some((item) => item.id === id),
	);
	const enabledFolderIds = [...new Set([...expandedIds, accountId])];
	const folderQueries = useQueries({
		queries: accountList.map((item) => ({
			...foldersQueryOptions(item.id),
			enabled: enabledFolderIds.includes(item.id),
		})),
	});
	const [pagination, setPagination] = useState<
		(FolderSelection & { offset: number }) | null
	>(null);
	const offset =
		pagination?.accountId === accountId && pagination.folder === folder
			? pagination.offset
			: 0;
	const [readerSelection, setReaderSelection] =
		useState<ReaderSelection | null>(null);
	const activeReader =
		readerSelection?.accountId === accountId &&
		readerSelection.folder === folder
			? readerSelection
			: null;
	const messages = useQuery(
		messagesQueryOptions(accountId, { folder, offset, limit: 50 }),
	);
	const message = useQuery({
		...messageQueryOptions(accountId, activeReader?.uid ?? 0, folder),
		enabled: activeReader !== null,
	});
	const [showCompose, setShowCompose] = useState(false);
	const [sourceAccountId, setSourceAccountId] = useState<string>();
	const send = useMutation({
		mutationFn: ({ accountId, composition }: SendVariables) =>
			sendMessage(accountId, composition),
		onSuccess: async (_result, variables) => {
			await queryClient.invalidateQueries({
				queryKey: ["mailbox", variables.accountId, "messages"],
			});
			setShowCompose(false);
		},
	});
	const activeFolder = { accountId, folderPath: folder };
	const sections: AccountFolderSection[] = accountList.map((item, index) => {
		const expanded = enabledFolderIds.includes(item.id);
		return {
			account: item,
			expanded,
			folders: accountFoldersState(folderQueries[index], expanded),
			onRefresh: () => void folderQueries[index]?.refetch(),
		};
	});

	return (
		<main className="h-full min-h-0">
			<WebmailView
				sections={sections}
				activeFolder={activeFolder}
				onToggleAccount={(id) => {
					setExpandedAccountIds((current) =>
						current.includes(id)
							? current.filter((item) => item !== id)
							: [...current, id],
					);
				}}
				messages={messageListProps(messages, {
					selectedUid: activeReader?.uid ?? null,
					onRefresh: () => void messages.refetch(),
					onSelect: (event) =>
						setReaderSelection({
							accountId,
							folder,
							uid: Number(event.currentTarget.value),
						}),
					onPage: (event) => {
						setPagination({
							accountId,
							folder,
							offset: Number(event.currentTarget.value),
						});
						setReaderSelection(null);
					},
				})}
				reader={readerProps(message, {
					selectedUid: activeReader?.uid ?? null,
					onClose: () => setReaderSelection(null),
					onRetry: () => void message.refetch(),
				})}
				onCompose={() => {
					setSourceAccountId(accountId);
					setShowCompose(true);
				}}
				compose={
					showCompose
						? {
								status: send.isPending
									? "sending"
									: send.isError
										? "error"
										: "ready",
								onSubmit: (composition) =>
									send.mutate({
										accountId: sourceAccountId ?? accountId,
										composition,
									}),
								onCancel: () => setShowCompose(false),
								sourceAccount: {
									accounts: accountList,
									accountId: sourceAccountId ?? accountId,
									onChange: setSourceAccountId,
								},
							}
						: undefined
				}
			/>
		</main>
	);
}

function selectAccount(
	accounts: readonly MailAccount[],
	accountId: string | undefined,
): MailAccount | null {
	return accountId === undefined
		? (accounts[0] ?? null)
		: (accounts.find((account) => account.id === accountId) ?? null);
}

function matchQuery<T, R>(
	query: QueryState<T> | undefined,
	matchers: QueryMatchers<T, R>,
): R {
	if (query?.isError) {
		return matchers.error();
	}
	if (!query || query.isPending || query.data === undefined) {
		return matchers.pending();
	}
	return matchers.success(query.data);
}

function accountFoldersState(
	query: QueryState<readonly MailFolder[]> | undefined,
	expanded: boolean,
): AccountFoldersState {
	return expanded
		? matchQuery<readonly MailFolder[], AccountFoldersState>(query, {
				pending: () => ({ status: "loading" }),
				error: () => ({ status: "error" }),
				success: (folders) => ({ status: "ready", folders }),
			})
		: { status: "ready", folders: query?.data ?? [] };
}

function messageListProps(
	query: QueryState<MailMessagePage>,
	actions: {
		selectedUid: number | null;
		onRefresh: () => void;
		onSelect: MessageActionHandler;
		onPage: MessageActionHandler;
	},
): MessageListViewProps {
	return matchQuery<MailMessagePage, MessageListViewProps>(query, {
		pending: () => ({
			status: "loading" as const,
			onRefresh: actions.onRefresh,
		}),
		error: () => ({ status: "error" as const, onRefresh: actions.onRefresh }),
		success: (page) => ({ status: "ready" as const, page, ...actions }),
	});
}

function readerProps(
	query: QueryState<MailMessageDetail | null>,
	actions: {
		selectedUid: number | null;
		onClose: () => void;
		onRetry: () => void;
	},
): MessageReaderViewProps {
	return actions.selectedUid === null
		? { status: "ready", message: null, onClose: actions.onClose }
		: matchQuery<MailMessageDetail | null, MessageReaderViewProps>(query, {
				pending: () => ({
					status: "loading" as const,
					onClose: actions.onClose,
				}),
				error: () => ({
					status: "error" as const,
					onClose: actions.onClose,
					onRetry: actions.onRetry,
				}),
				success: (message) => ({
					status: "ready" as const,
					message,
					onClose: actions.onClose,
				}),
			});
}
