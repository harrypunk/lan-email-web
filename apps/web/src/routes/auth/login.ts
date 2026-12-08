import { createFileRoute } from "@tanstack/react-router";
import { getAuthHandlers } from "#/server/auth-services";

export const Route = createFileRoute("/auth/login")({
	server: {
		handlers: {
			GET: async () => (await getAuthHandlers()).login(),
		},
	},
});
