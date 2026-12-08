/**
 * Real-provider smoke test for generic OIDC discovery and login initialization.
 *
 * Reads OIDC_ISSUER, OIDC_CLIENT_ID, and OIDC_REDIRECT_URI. This does not submit
 * credentials, redeem a callback, or require a client secret. Never print the
 * authorization URL because it contains state and nonce values.
 */
import { OidcIdentityProvider } from "@email-core/server";

const provider = await OidcIdentityProvider.discover({
	issuer: Bun.env.OIDC_ISSUER ?? "",
	clientId: Bun.env.OIDC_CLIENT_ID ?? "",
	redirectUri: Bun.env.OIDC_REDIRECT_URI ?? "",
});
await provider.beginLogin();
console.log("OIDC discovery: OK");
console.log("OIDC login initialization: OK");
