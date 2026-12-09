import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/api/accounts/$accountId/folders")({
	server: {
		handlers: {
			GET: ({ context, request, params }) =>
				requireApplication(context).mail.listFolders(request, params.accountId),
		},
	},
});
