import { createFileRoute } from "@tanstack/react-router";
import { getAuthHandlers } from "#/server/auth-services";

export const Route = createFileRoute("/auth/logout")({
	server: {
		handlers: {
			POST: async ({ request }) => (await getAuthHandlers()).logout(request),
		},
	},
});
