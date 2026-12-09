import { createAccountHandlers } from "./account-handlers";
import { getSessionService } from "./auth-services";
import { getPersistence } from "./persistence";

let handlers: ReturnType<typeof createAccountHandlers> | undefined;

export function getAccountHandlers(): ReturnType<typeof createAccountHandlers> {
	if (handlers) {
		return handlers;
	}
	handlers = createAccountHandlers(
		getPersistence().accounts,
		getSessionService(),
	);
	return handlers;
}
