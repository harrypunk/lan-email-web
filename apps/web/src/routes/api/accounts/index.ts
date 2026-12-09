import { createFileRoute } from "@tanstack/react-router";
import { getAccountHandlers } from "#/server/account-services";

export const Route = createFileRoute("/api/accounts/")({
	server: {
		handlers: {
			GET: async ({ request }) => getAccountHandlers().listAccounts(request),
		},
	},
});
