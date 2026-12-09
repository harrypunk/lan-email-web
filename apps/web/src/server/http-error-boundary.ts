import {
	AccountOperationError,
	AccountOperationErrorCode,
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
		throw error;
	}
}
