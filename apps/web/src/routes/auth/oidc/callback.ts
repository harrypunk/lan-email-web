import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/auth/oidc/callback")({
	server: {
		handlers: {
			GET: ({ context, request }) =>
				requireApplication(context).auth.callback(request),
		},
	},
});
