import { createFileRoute } from "@tanstack/react-router";
import { getAuthHandlers } from "#/server/auth-services";

export const Route = createFileRoute("/auth/oidc/callback")({
	server: {
		handlers: {
			GET: async ({ request }) => (await getAuthHandlers()).callback(request),
		},
	},
});
