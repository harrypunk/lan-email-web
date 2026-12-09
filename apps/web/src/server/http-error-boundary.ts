import {
	AccountOperationError,
	AccountOperationErrorCode,
	MailReadError,
	MailReadErrorCode,
} from "@lan-mail/email-core/server";

const httpErrorRules = [
	{
		errorType: AccountOperationError,
		code: AccountOperationErrorCode.AccountNotOwned,
		status: 404,
	},
	{
		errorType: MailReadError,
		code: MailReadErrorCode.InvalidInput,
		status: 400,
	},
	{
		errorType: MailReadError,
		code: MailReadErrorCode.MessageTooLarge,
		status: 422,
	},
] as const;

export async function withHttpErrorBoundary(
	operation: () => Promise<Response>,
): Promise<Response> {
	try {
		return await operation();
	} catch (error: unknown) {
		const rule = httpErrorRules.find(
			(rule) => error instanceof rule.errorType && error.code === rule.code,
		);
		if (rule) {
			return new Response(null, { status: rule.status });
		}
		throw error;
	}
}
