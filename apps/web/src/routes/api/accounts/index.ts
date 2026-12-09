import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/api/accounts/")({
	server: {
		handlers: {
			GET: ({ context, request }) =>
				requireApplication(context).accounts.listAccounts(request),
			POST: ({ context, request }) =>
				requireApplication(context).accounts.createAccount(request),
		},
	},
});
