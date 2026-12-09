import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/api/accounts/$accountId/verify")({
	server: {
		handlers: {
			POST: ({ context, request, params }) =>
				requireApplication(context).mail.verifyImap(request, params.accountId),
		},
	},
});
