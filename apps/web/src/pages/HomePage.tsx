import { useQuery } from "@tanstack/react-query";
import { Navigate } from "@tanstack/react-router";
import { LoginPageView } from "#/components/auth/LoginPageView";
import { accountsQueryOptions } from "#/lib/accounts";
import { useSession } from "#/lib/session";

export function HomePage() {
	const session = useSession();

	if (session.isPending) {
		return null;
	}
	if (session.isError || session.data === null) {
		return <LoginPageView loginUrl="/auth/login" />;
	}
	return <MailboxRedirect />;
}

function MailboxRedirect() {
	const accounts = useQuery(accountsQueryOptions());

	if (accounts.isPending) {
		return null;
	}
	const account = accounts.data?.[0];
	if (accounts.isError || account === undefined) {
		return <Navigate to="/accounts" replace />;
	}
	return (
		<Navigate
			to="/mailbox/$accountId"
			params={{ accountId: account.id }}
			replace
		/>
	);
}
