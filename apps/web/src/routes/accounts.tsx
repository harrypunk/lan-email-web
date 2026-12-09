import type {
	MailAccount,
	ProvisionMailAccountInput,
} from "@lan-mail/email-core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { AccountFormStatus } from "#/components/accounts/AccountFormView";
import { AccountFormView } from "#/components/accounts/AccountFormView";
import type {
	AccountActionHandler,
	AccountListViewProps,
} from "#/components/accounts/AccountListView";
import { AccountListView } from "#/components/accounts/AccountListView";
import {
	ACCOUNTS_QUERY_KEY,
	accountsQueryOptions,
	createAccount,
	deleteAccount,
} from "#/lib/accounts";

export const Route = createFileRoute("/accounts")({ component: AccountsPage });

export function AccountsPage() {
	const queryClient = useQueryClient();
	const accounts = useQuery(accountsQueryOptions());
	const [showForm, setShowForm] = useState(false);
	const [selectedId, setSelectedId] = useState<string>();
	const create = useMutation({
		mutationFn: (input: ProvisionMailAccountInput) => createAccount(input),
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
			setShowForm(false);
		},
	});
	const remove = useMutation({
		mutationFn: (accountId: string) => deleteAccount(accountId),
		onSuccess: async (_result, accountId) => {
			if (selectedId === accountId) {
				setSelectedId(undefined);
			}
			await queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
		},
	});

	const onAdd = () => setShowForm(true);
	const accountList = accountListProps(accounts, {
		selectedId,
		onAdd,
		onRetry: () => void accounts.refetch(),
		onSelect: (event) => setSelectedId(event.currentTarget.value),
		onDelete: (event) => {
			const accountId = event.currentTarget.value;
			if (window.confirm("Delete this account and its stored connection?")) {
				remove.mutate(accountId);
			}
		},
	});

	return (
		<main className="page-wrap space-y-4 px-4 py-8">
			<AccountListView {...accountList} />
			{remove.isError && (
				<p role="alert" className="text-sm text-[var(--sea-ink-soft)]">
					The account could not be deleted. Try again.
				</p>
			)}
			{showForm && (
				<AccountFormView
					status={formStatus(create.status)}
					onSubmit={(input) => create.mutate(input)}
					onCancel={() => setShowForm(false)}
				/>
			)}
		</main>
	);
}

function accountListProps(
	query: {
		isPending: boolean;
		isError: boolean;
		data?: readonly MailAccount[];
	},
	actions: {
		selectedId?: string;
		onAdd: AccountActionHandler;
		onRetry: AccountActionHandler;
		onSelect: AccountActionHandler;
		onDelete: AccountActionHandler;
	},
): AccountListViewProps {
	if (query.isPending) {
		return { status: "loading", onAdd: actions.onAdd };
	}
	if (query.isError) {
		return {
			status: "error",
			onAdd: actions.onAdd,
			onRetry: actions.onRetry,
		};
	}
	return {
		status: "ready",
		accounts: query.data ?? [],
		selectedId: actions.selectedId,
		onAdd: actions.onAdd,
		onSelect: actions.onSelect,
		onDelete: actions.onDelete,
	};
}

function formStatus(
	status: "pending" | "error" | "success" | "idle",
): AccountFormStatus {
	if (status === "pending") {
		return "saving";
	}
	if (status === "error") {
		return "error";
	}
	return "ready";
}
