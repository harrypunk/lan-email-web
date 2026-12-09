import type { LocalUser } from "@lan-mail/email-core";
import type {
	AuthenticatedSession,
	SessionReader,
} from "@lan-mail/email-core/server";
import {
	clearSessionCookie,
	createSessionCookie,
	readSessionCookie,
} from "@lan-mail/email-core/server";
import { noStoreJson } from "./http-response";
import { withSession } from "./session-boundary";

export interface AuthSessionService {
	beginLogin(): Promise<string>;
	completeLogin(callbackUrl: string): Promise<AuthenticatedSession>;
	logout(token: string): Promise<void>;
}

export interface AuthUserRepository {
	findById(userId: string): Promise<LocalUser | null>;
}

export interface AuthHandlerDependencies {
	sessions: SessionReader;
	users: AuthUserRepository;
}

export function createAuthHandlers(
	service: AuthSessionService,
	dependencies: AuthHandlerDependencies,
) {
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
		session(request: Request): Promise<Response> {
			return withSession(request, dependencies.sessions, async (userId) => {
				const user = await dependencies.users.findById(userId);
				return user === null
					? new Response(null, { status: 401 })
					: noStoreJson({ user });
			});
		},
	};
}

function redirectHome(cookie: string): Response {
	return new Response(null, {
		status: 302,
		headers: { location: "/", "set-cookie": cookie },
	});
}
