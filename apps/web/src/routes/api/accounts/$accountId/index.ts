import { createFileRoute } from "@tanstack/react-router";
import { getAccountHandlers } from "#/server/account-services";

export const Route = createFileRoute("/api/accounts/$accountId/")({
	server: {
		handlers: {
			DELETE: async ({ request, params }) =>
				getAccountHandlers().deleteAccount(request, params.accountId),
		},
	},
});
