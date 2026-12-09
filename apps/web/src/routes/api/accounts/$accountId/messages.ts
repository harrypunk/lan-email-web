import { createFileRoute } from "@tanstack/react-router";
import { getMailHandlers } from "#/server/mail-services";

export const Route = createFileRoute("/api/accounts/$accountId/messages")({
	server: {
		handlers: {
			GET: async ({ request, params }) =>
				getMailHandlers().listMessages(request, params.accountId),
			POST: async ({ request, params }) =>
				getMailHandlers().sendMessage(request, params.accountId),
		},
	},
});
