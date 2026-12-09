import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/auth/session")({
	server: {
		handlers: {
			GET: ({ context, request }) =>
				requireApplication(context).auth.session(request),
		},
	},
});
