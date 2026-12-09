import { createFileRoute } from "@tanstack/react-router";
import { getMailHandlers } from "#/server/mail-services";

export const Route = createFileRoute("/api/accounts/$accountId/folders")({
	server: {
		handlers: {
			GET: async ({ request, params }) =>
				getMailHandlers().listFolders(request, params.accountId),
		},
	},
});
