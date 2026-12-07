export type { Clock } from "@email-core/server/clock";
export { SystemClock } from "@email-core/server/clock";
export type {
	HttpClient,
	HttpRequest,
	HttpResponse,
} from "@email-core/server/http";
export { FetchHttpClient } from "@email-core/server/http";
export type {
	AuthorizationCodeFlowOptions,
	CompleteAuthorizationInput,
	CompleteAuthorizationResult,
	StartAuthorizationInput,
	StartAuthorizationResult,
} from "@email-core/server/oauth/authorization-code-flow";
export { AuthorizationCodeFlow } from "@email-core/server/oauth/authorization-code-flow";
export type {
	OAuthAuthorizationCodeInput,
	OAuthAuthorizationUrlInput,
	OAuthProvider,
	OAuthRefreshTokenInput,
	OAuthTokenSet,
} from "@email-core/server/oauth/contracts";
export type { OAuthTokenOperation } from "@email-core/server/oauth/errors";
export {
	OAuthAuthorizationError,
	OAuthProviderError,
	OAuthReauthorizationRequiredError,
	OAuthTransactionError,
} from "@email-core/server/oauth/errors";
export type {
	MicrosoftOAuthConfig,
	MicrosoftOAuthDependencies,
} from "@email-core/server/oauth/microsoft";
export { MicrosoftOAuthProvider } from "@email-core/server/oauth/microsoft";
export type { OAuthSecurity } from "@email-core/server/oauth/security";
export { WebCryptoOAuthSecurity } from "@email-core/server/oauth/security";
export type {
	ConsumeOAuthTransactionInput,
	OAuthTransaction,
	OAuthTransactionStore,
} from "@email-core/server/oauth/transactions";
export { InMemoryOAuthTransactionStore } from "@email-core/server/oauth/transactions";
