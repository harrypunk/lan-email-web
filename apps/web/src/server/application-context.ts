import type { Application } from "./application";

export function requireApplication(
	context: { application: Application } | undefined,
): Application {
	if (context === undefined) {
		throw new Error("Application request context is not initialized.");
	}
	return context.application;
}
