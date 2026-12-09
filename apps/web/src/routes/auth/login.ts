import { createFileRoute } from "@tanstack/react-router";
import { requireApplication } from "#/server/application-context";

export const Route = createFileRoute("/auth/login")({
	server: {
		handlers: {
			GET: ({ context }) => requireApplication(context).auth.login(),
		},
	},
});
