import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/mailbox/$accountId")({
	component: function LegacyMailboxRoute() {
		const { accountId } = Route.useParams();
		return (
			<Navigate
				to="/mailbox"
				search={{ account: accountId, folder: "INBOX" }}
				replace
			/>
		);
	},
});
