import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/api/accounts/$accountId/")({
	server: {
		handlers: {
			DELETE: ({ context, request, params }) =>
				requireApplication(context).accounts.deleteAccount(
					request,
					params.accountId,
				),
		},
	},
});
