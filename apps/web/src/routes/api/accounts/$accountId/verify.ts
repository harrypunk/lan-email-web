import { createFileRoute } from "@tanstack/react-router";
import { getMailHandlers } from "#/server/mail-services";

export const Route = createFileRoute("/api/accounts/$accountId/verify")({
	server: {
		handlers: {
			POST: async ({ request, params }) =>
				getMailHandlers().verifyImap(request, params.accountId),
		},
	},
});
