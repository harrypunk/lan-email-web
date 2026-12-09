import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/api/accounts/$accountId/messages")({
	server: {
		handlers: {
			GET: ({ context, request, params }) =>
				requireApplication(context).mail.listMessages(
					request,
					params.accountId,
				),
			POST: ({ context, request, params }) =>
				requireApplication(context).mail.sendMessage(request, params.accountId),
		},
	},
});
