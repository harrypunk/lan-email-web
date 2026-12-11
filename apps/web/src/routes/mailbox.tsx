import { createFileRoute } from "@tanstack/react-router";
import { validateMailboxSearch } from "#/lib/mailbox-search";
import { MailboxPage } from "#/pages/MailboxPage";

export const Route = createFileRoute("/mailbox")({
	validateSearch: validateMailboxSearch,
	component: MailboxPage,
});
