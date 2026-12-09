import {
	AccountOperationError,
	AccountOperationErrorCode,
	MailReadError,
	MailReadErrorCode,
} from "@lan-mail/email-core/server";

export async function withHttpErrorBoundary(
	operation: () => Promise<Response>,
): Promise<Response> {
	try {
		return await operation();
	} catch (error: unknown) {
		if (
			error instanceof AccountOperationError &&
			error.code === AccountOperationErrorCode.AccountNotOwned
		) {
			return new Response(null, { status: 404 });
		}
		if (
			error instanceof MailReadError &&
			error.code === MailReadErrorCode.InvalidInput
		) {
			return new Response(null, { status: 400 });
		}
		throw error;
	}
}
