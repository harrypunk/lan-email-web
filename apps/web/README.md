# `@lan-mail/web`

TanStack Start web application built with Rsbuild, React, and Tailwind CSS.
The root route uses `ssr: "data-only"`: server loaders/functions supply data and
application UI renders in the browser. The document shell remains minimal, with
the header, footer, and page UI in the client-only root component. Child routes
can use `ssr: false` for browser-only loaders, but cannot restore full SSR beneath
the data-only root.

Frontend server state uses TanStack Query with one QueryClient per mounted root.
`useSession()` reads the real `/auth/session` endpoint, maps 401 to signed-out, and
validates public user metadata. Header controls provide SSO login, retry, and logout;
logout clears all cached private data before navigating home. Valibot validates API
payloads. Shared shadcn-style Button, Badge, and Spinner primitives use CVA, Radix
Slot, and `cn()` rather than repeating Tailwind variant lists. Icons come from Lucide.
Storybook uses CSF 4 (`defineMain` → `definePreview` → `preview.meta` →
`meta.story`) with `storybook-react-rsbuild` and a Storybook-only Rsbuild config. Pure
component stories live beside components as `*.stories.tsx` and import preview config
through the exact `#storybook/preview` alias; page composition and
side effects remain separate. Automated component interactions use Vitest, happy-dom,
and Testing Library in `test/components`, with mock view state and callbacks. The root
`bun run test` command runs both the Bun API tests and this Vitest component suite.

`/accounts` uses the real account API through TanStack Query. The page owns form
visibility, selection, confirmation, and create/delete mutations; the pure account
views contain no side effects. A mocked-fetch integration test covers account creation,
list invalidation, and form closing. Account mailboxes use semantic typed links.

`/mailbox` is a user-level workspace backed by validated `account`/`folder` search
parameters. Every owned account has an independently collapsible folder section, loaded
on expansion; selected-folder reads and pagination are account-scoped without remounting
the sidebar. Compose defaults its **From** selector to the current account but can send
through any owned source account. Successful sends invalidate only that source account's
message pages and close compose. Legacy `/mailbox/:accountId` links redirect to the new
workspace. Pure webmail views remain side-effect free. Message bodies prefer
allowlist-sanitized HTML with preserved plain-text fallback; remote images are inert
buttons until individually approved. Mocked-fetch integration tests cover lazy expansion,
multi-account reads, independent source selection, text/HTML, click-to-load images, and
sending/closing compose without contacting a real provider.

Run from the repository root with `bun run dev`, or target this package directly:

```bash
bun --filter @lan-mail/web dev
bun --filter @lan-mail/web typecheck
bun --filter @lan-mail/web build
bun --filter @lan-mail/web storybook
bun --filter @lan-mail/web build:storybook
```

Shared browser-safe account and mail contracts come from `@lan-mail/email-core`. Future
IMAP/SMTP clients, credential storage, and Drizzle repositories must run only in
Bun server modules and must never enter browser bundles.

`createAuthHandlers()` wraps the `AuthSessionService` interface with login redirect,
callback cookie creation, and logout deletion/clearing. `GET /auth/session` returns
only the current local user's public metadata with no-store caching; missing,
inactive, or orphaned sessions return 401. The handlers are tested with fake identity
and persistence interfaces.

`createAccountHandlers()` provisions, lists, and removes accounts using the session
user's local ID. Creation accepts exact JSON connection fields, encrypts the password
through `AccountProvisioningService`, and returns 201 with only public metadata.
Listing uses no-store JSON; deletion returns 204 and remains idempotent for unknown
or non-owned accounts.

`createMailHandlers()` provides session-required folder, message-page, and bounded
HTML/plain-text read boundaries around `AccountMailService`. Missing or inactive sessions
return 401, inaccessible accounts or absent messages return 404, and invalid queries
return 400. Message pages accept `folder`, optional `offset`, and optional `limit`;
individual reads require `folder` and a numeric UID in the path. Bounded-read overflow
returns 422. Plain-text sending accepts JSON `to`/`subject`/`text`, returns 204 on
success, and maps rejected SMTP sends to 502. IMAP verification returns 204, maps
invalid configuration to 400, and maps upstream authentication failure to 502.
Successful responses use `Cache-Control: no-store`.
`withHttpErrorBoundary()` is the single web-level rejection-to-response translation;
other operational failures rethrow unchanged rather than becoming a misleading 404.
Core services remain HTTP-agnostic.

`createApplication()` explicitly wires isolated services and persistence without
mutable per-service globals. `start.ts` performs OIDC discovery once at the application
entry and request middleware exposes the resulting instance as `context.application`.
Each instance has `dispose()` for its owned database resources. `createPersistence()`
selects a factory from the `LAN_MAIL_DATABASE_URL` scheme, so new adapters do not add
new selection variables.
Configuration uses Bun environment variables:

```text
OIDC_ISSUER
OIDC_CLIENT_ID
OIDC_CLIENT_SECRET        # optional for public clients
OIDC_REDIRECT_URI
LAN_MAIL_DATABASE_URL     # defaults to sqlite:./lan-mail.db
LAN_MAIL_CREDENTIAL_KEY   # Base64-encoded 32-byte account credential key
```

Examples:

```text
sqlite:./lan-mail.db
sqlite:/var/lib/lan-mail/lan-mail.db
sqlite::memory:
mysql://user:password@my.db.lan:3456/lan_mail?tls=true
```

SQLite uses synchronous `bun:sqlite` calls and is intended for lightweight embedded
use. MySQL `?tls=true` keeps certificate verification enabled and does not enable
public-key retrieval or custom trust stores. Apply the appropriate generated migrations before
starting against a new database; application creation never applies migrations
automatically.

Server routes use `context.application` and contain no protocol logic:

```text
GET  /auth/login
GET  /auth/oidc/callback
GET  /auth/session
POST /auth/logout
GET  /api/accounts
POST /api/accounts
DELETE /api/accounts/:accountId
POST /api/accounts/:accountId/verify
GET  /api/accounts/:accountId/folders
GET  /api/accounts/:accountId/messages?folder=INBOX&offset=0&limit=50
POST /api/accounts/:accountId/messages
GET  /api/accounts/:accountId/messages/:uid?folder=INBOX
```
