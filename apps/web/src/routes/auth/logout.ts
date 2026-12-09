import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/auth/logout")({
	server: {
		handlers: {
			POST: ({ context, request }) =>
				requireApplication(context).auth.logout(request),
		},
	},
});
