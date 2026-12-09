import {
	AccountOperationError,
	AccountOperationErrorCode,
	AuthenticationError,
	MailAccountRepositoryError,
	MailAccountRepositoryErrorCode,
	MailReadError,
	MailReadErrorCode,
	MailSendError,
	MailSendErrorCode,
} from "@lan-mail/email-core/server";

const httpErrorRules = [
	{
		errorType: AuthenticationError,
		code: "invalid_config",
		status: 400,
	},
	{
		errorType: AuthenticationError,
		code: "authentication_failed",
		status: 502,
	},
	{
		errorType: AccountOperationError,
		code: AccountOperationErrorCode.AccountNotOwned,
		status: 404,
	},
	{
		errorType: MailAccountRepositoryError,
		code: MailAccountRepositoryErrorCode.InvalidInput,
		status: 400,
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
	{
		errorType: MailSendError,
		code: MailSendErrorCode.InvalidInput,
		status: 400,
	},
	{
		errorType: MailSendError,
		code: MailSendErrorCode.SendFailed,
		status: 502,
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
