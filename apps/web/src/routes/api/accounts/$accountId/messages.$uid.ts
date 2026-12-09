import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/api/accounts/$accountId/messages/$uid")({
	server: {
		handlers: {
			GET: ({ context, request, params }) =>
				requireApplication(context).mail.readMessage(
					request,
					params.accountId,
					params.uid,
				),
		},
	},
});
