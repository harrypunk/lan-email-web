# Microsoft Outlook OAuth

This increment implements Microsoft identity platform authorization-code flow with
PKCE for Outlook/Microsoft 365. It is a headless server library: callers receive an
authorization URL and later supply the callback `state` and `code`.

## Official Microsoft documentation

Use Microsoft's guides as the protocol source of truth:

- [OAuth 2.0 authorization-code flow and PKCE](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow):
  authorization, callback errors, code exchange, refresh, and token responses.
- [Authenticate IMAP, POP, and SMTP applications using OAuth](https://learn.microsoft.com/en-us/exchange/client-developer/legacy-protocols/how-to-authenticate-an-imap-pop-smtp-application-by-using-oauth):
  Outlook mailbox scopes and protocol-specific requirements.
- [OpenID Connect on the Microsoft identity platform](https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc):
  OIDC discovery, ID tokens, UserInfo, and validation.
- [Redirect URI best practices and limitations](https://learn.microsoft.com/en-us/entra/identity-platform/reply-url):
  exact matching, loopback rules, and platform restrictions.
- [Microsoft-supported authentication libraries](https://learn.microsoft.com/en-us/entra/identity-platform/reference-v2-libraries):
  official library options, including [MSAL Node](https://github.com/AzureAD/microsoft-authentication-library-for-js/tree/dev/lib/msal-node).

Microsoft explicitly recommends a Microsoft-built authentication library rather
than manually crafting raw OAuth requests. This custom adapter remains under
review; before production use, evaluate MSAL's headless authorization-code/PKCE
support and verify its compatibility with Bun. Do not assume compatibility from
its package name or Node-oriented documentation.

## App registration (operator only)

Microsoft's [Exchange OAuth guide](https://learn.microsoft.com/en-us/exchange/client-developer/legacy-protocols/how-to-authenticate-an-imap-pop-smtp-application-by-using-oauth)
explicitly states that OAuth2 IMAP/POP/SMTP is available to both Microsoft 365 and
Outlook.com users. A personal mailbox user does **not** need a business account,
an Entra tenant, or access to the Entra admin center to authorize an already
registered application.

Only the operator who registers LAN Mail needs administrative access:

1. Open [App registrations in the Azure portal](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade).
   Follow Microsoft's [application-registration guide](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app)
   if the registration steps are unclear.
2. Register a **Web** application and add the exact redirect URI used by LAN Mail.
3. For personal Outlook.com mailboxes, set **Supported account types** to either
   **Personal Microsoft accounts only** or **Any Entra ID tenant + Personal
   Microsoft accounts**.
4. Use `MICROSOFT_TENANT=consumers` for a personal-only registration, or `common`
   for a registration supporting both organizational and personal accounts.
   Do not use an organizational tenant ID for a personal mailbox.

If Microsoft routes the operator's personal account to the shared **Microsoft
Services** tenant and denies management access, that account cannot register the
application there. This is an operator setup blocker: use an existing
organizational tenant where you have application-registration permission, or an
Azure account/tenant you administer. Do not ask mailbox users to become guests in
Microsoft Services, and do not borrow another application's client identity.

The default requested scopes are:

```text
openid profile email offline_access
https://outlook.office.com/IMAP.AccessAsUser.All
https://outlook.office.com/SMTP.Send
```

`prompt=select_account` is the default so connecting another account at the same
provider does not silently reuse the wrong signed-in Microsoft identity.

A client secret is optional for public clients using PKCE. Confidential clients
can supply one; it is sent only in the server-to-server token request. Provider
credentials and token responses must never be logged or returned to a browser.

## Headless usage

```ts
import {
  AuthorizationCodeFlow,
  InMemoryOAuthTransactionStore,
  MicrosoftOAuthProvider,
} from "@lan-mail/email-core/server";

const microsoft = new MicrosoftOAuthProvider({
  clientId: process.env.MICROSOFT_CLIENT_ID!,
  clientSecret: process.env.MICROSOFT_CLIENT_SECRET, // optional
  tenant: "common",
  redirectUri: "https://mail.blackpink.io/oauth/microsoft/callback",
});

// Development example only. Deployed callbacks require durable, atomic storage.
const transactions = new InMemoryOAuthTransactionStore();
const flow = new AuthorizationCodeFlow({ provider: microsoft, transactions });

const pending = await flow.start({ userId: "local-user-id" });
// Open pending.authorizationUrl through the caller's chosen UI/headless mechanism.

const result = await flow.complete({
  expectedUserId: "local-user-id",
  state: callbackState,
  code: callbackCode,
});
// The caller supplies its authenticated local user ID. A mismatch consumes and
// rejects the transaction before Microsoft receives the authorization code.
// result.userId comes from the original transaction, not provider callback input.
// Encrypt and persist result.tokens in the next server-side integration layer.

const refreshToken = result.tokens.refreshToken;
if (!refreshToken) {
  throw new Error("Microsoft did not return a refresh token; check offline_access consent.");
}

const refreshed = await microsoft.refreshAccessToken({
  refreshToken,
  grantedScopes: result.tokens.scopes,
});
// Load grantedScopes from the persisted grant on later refreshes. If Microsoft
// omits scope in the response, these known scopes are preserved rather than
// assuming every currently configured scope was granted.
// Persist refreshed.refreshToken immediately when Microsoft rotates it.
```

`start` generates a high-entropy state and PKCE verifier. Only a SHA-256 state
digest is passed to the transaction store; the raw verifier and expiry are held in
the transaction. Transactions are single-use and expire after ten minutes by
default. A missing, expired, mismatched, or replayed callback throws
`OAuthTransactionError` before a token request.

A provider-error callback supplies `error` instead of `code`. Valid
`access_denied` and `interaction_required` callbacks are also verified against the
expected user and consumed once, then throw `OAuthAuthorizationError` with the
provider's error code. They do not trigger a token exchange.

A refresh failure with `invalid_grant` throws
`OAuthReauthorizationRequiredError`. The caller should mark the account as
disconnected and require explicit user authorization; no Basic Auth fallback is
provided.

Token requests use a 15-second deadline by default. Callers can pass an
`AbortSignal` through callback completion or refresh to cancel in-flight work;
the transport combines that signal with its deadline.

## Live CLI proof

With a Microsoft **Web** app registration and the exact loopback redirect URI
configured, run the local-only proof:

```bash
export MICROSOFT_CLIENT_ID="<app-client-id>"
export MICROSOFT_TENANT="common" # or your deliberate tenant selection
# Optional for a confidential client:
# export MICROSOFT_CLIENT_SECRET="<from-your-secret-store>"

bun --filter @lan-mail/email-core proof:microsoft
# Or, from the repository root:
bun ./packages/email-core/scripts/microsoft-oauth-proof.ts
```

The default callback is `http://127.0.0.1:8787/oauth/microsoft/callback`; override
it with `MICROSOFT_REDIRECT_URI` using another explicit IPv4 loopback port/path if
needed. Open the printed URL, consent with the test account, and let the CLI receive
the callback. It performs one refresh, reports only scopes and expiry timestamps,
and discards all token material on exit. No token or authorization-code values are
printed or written to disk.

## Important limits

- `InMemoryOAuthTransactionStore` is for tests/development only. Production
  storage must make `consume` atomic and survive the deployment's callback path.
- The returned ID token is **not validated** and must not be trusted for account
  identity. OIDC signature/issuer/audience/nonce validation or a separately
  authorized profile lookup is a later identity-resolution increment.
- Tokens are returned to the server caller but are not persisted. Add a token vault
  with encryption, ownership checks, and atomic refresh-token rotation before real
  mailbox use.
- Tests verify protocol requests and failure mapping using a fake transport. They
  do not replace Phase 0 testing against a real Microsoft app registration and
  Outlook mailbox.
