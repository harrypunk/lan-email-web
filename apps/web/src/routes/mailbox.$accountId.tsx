import { createFileRoute } from "@tanstack/react-router";
import { MailboxPage } from "#/pages/MailboxPage";

export const Route = createFileRoute("/mailbox/$accountId")({
	component: function MailboxRoute() {
		const { accountId } = Route.useParams();
		return <MailboxPage key={accountId} accountId={accountId} />;
	},
});
