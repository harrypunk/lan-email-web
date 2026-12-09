import type { SessionReader } from "@lan-mail/email-core/server";
import { currentSession } from "@lan-mail/email-core/server";
import { withHttpErrorBoundary } from "./http-error-boundary";

export function withSession(
	request: Request,
	sessions: SessionReader,
	operation: (userId: string) => Promise<Response>,
): Promise<Response> {
	return withHttpErrorBoundary(async () => {
		const session = await currentSession(request, sessions);
		return session === null
			? new Response(null, { status: 401 })
			: operation(session.userId);
	});
}
