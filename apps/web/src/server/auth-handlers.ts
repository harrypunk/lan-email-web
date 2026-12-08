import type { AuthenticatedSession } from "@lan-mail/email-core/server";
import {
	clearSessionCookie,
	createSessionCookie,
	readSessionCookie,
} from "@lan-mail/email-core/server";

export interface AuthSessionService {
	beginLogin(): Promise<string>;
	completeLogin(callbackUrl: string): Promise<AuthenticatedSession>;
	logout(token: string): Promise<void>;
}

export function createAuthHandlers(service: AuthSessionService) {
	return {
		async login(): Promise<Response> {
			return Response.redirect(await service.beginLogin(), 302);
		},
		async callback(request: Request): Promise<Response> {
			const authenticated = await service.completeLogin(request.url);
			return redirectHome(createSessionCookie(authenticated));
		},
		async logout(request: Request): Promise<Response> {
			const token = readSessionCookie(request);
			return token === null
				? redirectHome(clearSessionCookie())
				: service.logout(token).then(() => redirectHome(clearSessionCookie()));
		},
	};
}

function redirectHome(cookie: string): Response {
	return new Response(null, {
		status: 302,
		headers: { location: "/", "set-cookie": cookie },
	});
}
