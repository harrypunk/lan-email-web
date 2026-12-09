import { createFileRoute } from "@tanstack/react-router";
import { getMailHandlers } from "#/server/mail-services";

export const Route = createFileRoute("/api/accounts/$accountId/messages/$uid")({
	server: {
		handlers: {
			GET: async ({ request, params }) =>
				getMailHandlers().readMessage(request, params.accountId, params.uid),
		},
	},
});
