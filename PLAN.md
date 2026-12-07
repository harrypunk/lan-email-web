# LAN Mail: lightweight modern webmail evaluation

**Status: initial OAuth review fixes and an isolated openid-client Microsoft proof are implemented. Live provider proof, token persistence, identity validation, IMAP/SMTP, and frontend integration are not implemented or approved.**
**Date: 2026-12-07**

## Goal

Build a small, self-contained webmail application for a home LAN:

- Independent local users, with separate sessions and mail accounts.
- Multiple mail accounts per local user, including several accounts at the same
  provider.
- Built-in OAuth2/Modern Auth flows for Outlook/Microsoft 365 and Gmail.
- Responsive browser UI inspired by MacOS Mail and desktop Outlook.
- One small K3s deployment, not a production mail platform.

"Built-in provider support" means the application implements the provider flows.
It does **not** mean bundling shared provider credentials. Each operator still
registers and configures Google/Microsoft OAuth applications.

## Selected implementation structure

The evaluation has now selected a Bun workspace monorepo. The framework and
scaffold comparisons below remain as evaluation history; TanStack Start with
Rsbuild is the current web stack, not an undecided alternative.

```text
apps/
  web/                 TanStack Start, React, Rsbuild, and Tailwind CSS
  tui/                 Empty OpenTUI placeholder; no implementation yet
packages/
  email-core/          Shared account contracts and provider metadata
```

Apps may depend on `email-core`; core must not depend on an app or UI framework.
Browser-safe types and constants can live in the current core entry point.
`@lan-mail/email-core/server` is the server-only entry point and currently contains
the provider-neutral OAuth flow plus its Microsoft adapter. Shared token storage,
database repositories, and IMAP/SMTP socket code should join that server boundary
so web and TUI can reuse them without including server-only code in browser
bundles. Web-specific HTTP/session adapters belong in `apps/web`. This monorepo
change does not relax any provider-proof or security requirement below.

The web root route uses `ssr: "data-only"`, inherited by child routes.
Server-compatible loaders and server functions provide data while the application
UI renders in the browser. The server still emits a minimal document shell and
TanStack bootstrap payload, so this is client-rendered UI rather than a JSON-only
protocol. Routes whose loaders require browser APIs can use `ssr: false`. SSR
options only become more restrictive through inheritance, so `ssr: true` cannot
re-enable full SSR below the `data-only` root; supporting fully SSR subtrees would
require a less restrictive parent. This does not move OAuth, token, or
IMAP/SMTP secrets to the client: those operations still belong behind server
functions or HTTP handlers. Theme state is initialized in React without an inline
script, accepting a possible brief system-theme flash during client startup.

## Current review checkpoint

Bun is the only application runtime; production container images will use Bun
directly. Node compatibility is out of scope.

The initial review findings are now resolved: callback/user binding, single-use
provider-error callbacks, refresh scope preservation, request deadlines and
cancellation, and IPv6 redirect rejection all have focused tests.

The preferred OAuth library direction is `openid-client` 6.9.1 behind the existing
`OAuthProvider` interface. It is OpenID-certified, explicitly supports Bun, and
fits the planned encrypted token vault. Its isolated Microsoft proof passes
fake-fetch tests for discovery, authorization, exchange, refresh, cancellation,
and revoked grants. The original raw-HTTP adapter remains only as a comparison
until a live provider proof is complete. Neither adapter is approved for
production mailbox use yet.

### Single next increment

Run an OAuth-only live Microsoft proof before replacing the original adapter:
authorization URL, user consent, callback exchange, refresh, and revoked consent.
Leave IMAP/SMTP and identity persistence for following increments.

This requires operator action and cannot be completed with unit tests:

- Register a Microsoft application and deliberately select its account/tenant
  audience.
- Configure an exact HTTPS or supported loopback redirect URI.
- Provide a Microsoft test account that can consent to the required OIDC and
  Outlook IMAP/SMTP scopes.
- Supply client credentials only through local environment/secret handling; never
  commit them or print token responses.

Record the observed result in this plan. Stop on app-registration, consent,
issuer/ID-token, exchange, refresh, or revocation failures. Do not silently fall
back to Basic Auth or claim live support from mocks.

## Important judgement

A polished mail UI is comparatively easy. The difficult and security-sensitive
parts are:

- OAuth consent, PKCE, token encryption, refresh, revocation, and expiry.
- Multiple accounts per user without identity/ownership confusion.
- IMAP behavior across providers and large mailboxes.
- Safe rendering of untrusted HTML email and attachments.
- Correct SMTP sending and provider-specific error handling.

Start with a technical proof for these areas, not with a large template or a full
mail synchronization engine.

## Recommended stack

| Area | Initial choice | Reason |
|------|----------------|--------|
| Framework | TanStack Start + React + Rsbuild | Typed routing/server functions with data-only SSR by default and client-rendered route UI |
| Shared core | `@lan-mail/email-core` | Platform-independent account contracts and provider definitions for current and future clients |
| UI | Tailwind CSS; add shadcn/ui only where useful | Accessible components without a heavy admin framework |
| Terminal UI | OpenTUI in `apps/tui` later | Separate future client consuming the same core contracts |
| Client data | TanStack Router loaders; TanStack Query where useful | Mailbox caching/invalidation without unnecessary client state |
| Local data | Drizzle ORM with SQLite and MySQL/TiDB drivers | SQLite initially; existing TiDB supported without an application rewrite |
| Local auth | Better Auth or Auth.js behind a small adapter | Existing local-user/session patterns |
| IMAP | ImapFlow | TLS and OAuth access-token support |
| SMTP | Nodemailer | TLS/STARTTLS and OAuth access-token support |
| OAuth | `openid-client` behind provider-specific adapters | Certified OIDC implementation with explicit Bun support; local policy remains in core |
| Runtime | Bun only, not Edge or a separate Node target | Docker images use Bun directly; IMAP/SMTP require normal network sockets |

Pin stable dependency versions and use lockfiles. Do not treat an authentication
library as a complete multi-mailbox token vault without proving that behavior.

## Open-source frontend/template options

### 1. Create T3 App — recommended scaffold

<https://github.com/t3-oss/create-t3-app>

- MIT-licensed.
- Next.js, TypeScript, Tailwind, optional Drizzle/Auth.js or related choices.
- Modular CLI allows omitting tRPC, SaaS billing, and other unnecessary pieces.
- Add shadcn/ui components after scaffolding.

Recommended because it creates only the selected foundation rather than a large
application that must be stripped down.

### 2. Next Shadcn Dashboard Starter

<https://github.com/Kiranism/next-shadcn-dashboard-starter>

- MIT-licensed.
- Next.js, shadcn/ui, Tailwind, TanStack tables/forms/query.
- Useful sidebar, account, table, and form patterns.
- Includes auth/organizations/billing/AI-related functionality that must be
  removed. Use only if its dashboard layout saves meaningful time.

### 3. Official TanStack CLI / Start

<https://github.com/TanStack/cli>

- MIT-licensed tooling for TanStack Start/Router applications.
- Supports blank projects and optional Drizzle/TanStack Query/shadcn add-ons.
- Attractive for typed routing and client-side data workflows.
- Smaller body of mail/OAuth examples than Next.js. Prefer it only if TanStack
  Start itself is a desired technology to learn.

TanStack Query can be used inside Next.js; choosing TanStack Start is not needed
just to obtain Query/Table/Form.

### 4. Next Email Client — UI reference only for now

<https://github.com/leerob/next-email-client>

- Demonstrates a mail layout with Next.js App Router, Drizzle, Tailwind and
  shadcn/ui: thread lists, reading pane, search, and compose.
- Uses seeded Postgres data rather than real IMAP/SMTP/OAuth.
- No `LICENSE` file was found during evaluation. Study the layout, but do not copy
  code into another project until licensing is clarified.

### 5. Mail0 — reference, not the base

<https://github.com/Mail-0/Zero>

- MIT-licensed.
- Next.js, React, Tailwind, shadcn/ui, Node/Drizzle and provider integration.
- Much broader than this project, with AI and a substantial production stack.
- Inspect selected UI/provider patterns if useful; do not fork the whole product
  for a lightweight LAN client.

Avoid templates without an explicit license. A modern screenshot or a complete
README does not by itself make a repository safe to reuse.

## Proposed architecture

```text
Browser
  ├── Local login/session
  ├── Mailbox UI
  └── OAuth redirects
            │
            ▼
TanStack Start Bun server in `apps/web`
  ├── Local auth and per-user authorization checks
  ├── OAuth start/callback/refresh modules
  ├── Encrypted account/token records through Drizzle (SQLite or MySQL/TiDB)
  ├── ImapFlow for mailbox operations
  └── Nodemailer for SMTP send
            │
            ├── Microsoft authorization/token endpoints
            ├── Google authorization/token endpoints
            └── Provider IMAP/SMTP endpoints
```

Use one replica and one PVC initially. Fetch mailbox contents on demand rather
than building an offline mail store. Add a bounded metadata cache only after
measurement shows it is necessary.

## Database portability: SQLite and MySQL/TiDB

SQLite is the simplest initial deployment, not a required application dependency.
Use Drizzle from the beginning so local users, account ownership, sessions, OAuth
transactions, and encrypted tokens can also use the existing TiDB service or
another MySQL-compatible database.

Suggested configuration boundary:

```text
DB_DRIVER=sqlite
SQLITE_PATH=/var/lib/lan-mail/app.db

# Or:
DB_DRIVER=mysql
DB_HOST=lan-tidb-tidb.tidb-admin.svc.cluster.local
DB_PORT=4000
DB_NAME=lan_mail
DB_USER=lan_mail
DB_PASSWORD=<from-Kubernetes-Secret>
```

Rules for avoiding a SQLite-specific rewrite:

- Define explicit portable column types, lengths, nullability, indexes, and UTC
  timestamp behavior. Do not depend on SQLite's dynamic typing.
- Use portable string IDs such as UUID/ULID and UTF-8 text. Store encrypted token
  envelopes and JSON documents in a validated portable representation rather than
  relying on database-specific JSON operators.
- Keep queries in a repository layer. Isolate dialect-specific upserts, pagination,
  transactions, and error mapping instead of scattering raw SQL through handlers.
- Generate and commit separate Drizzle migrations for SQLite and MySQL. Review
  MySQL/TiDB index widths, transaction behavior, and migration locks explicitly.
- Run migrations as deliberate operator actions with a prior backup, not as an
  uncontrolled side effect on every application start.
- Run integration tests against both SQLite and a real MySQL/TiDB instance. Mocks
  and successful compilation do not prove SQL compatibility.
- Grant the MySQL user only `lan_mail.*` privileges. Database credentials must
  come from a Secret and must never appear in logs or browser variables.

MySQL/TiDB support provides deployment portability and a possible future shared
database path; it does not automatically provide HA or remove backup/restore work.

### Suggested data boundaries

```text
users
sessions

mail_accounts
  id
  user_id
  provider
  provider_account_id
  email
  enabled_scopes
  encrypted_refresh_token
  encrypted_access_token_cache
  access_token_expiry
  created_at / updated_at

oauth_transactions
  user_id
  provider
  state_hash
  pkce_verifier
  expiry
```

Every mail operation must verify that the current local user owns the referenced
`mail_account.id`. Never use only an email address as an ownership check.

Support multiple accounts at the same provider by using the provider's stable
account ID plus the local user ID. Do not silently merge a newly authorized
mailbox into an existing local identity.

## OAuth design

- Use authorization-code flow with `state`, PKCE, exact redirect URIs, and a
  short-lived server-side transaction record.
- Keep client secrets and refresh tokens server-side. Never expose them through
  `NEXT_PUBLIC_*`, browser storage, logs, or error responses.
- Encrypt stored refresh tokens with a stable key supplied through a Kubernetes
  Secret. Plan key backup and rotation before real use.
- Refresh tokens before expiry and persist a rotated refresh token whenever the
  provider returns a new one.
- Handle revoked consent and `invalid_grant` as a disconnected account requiring
  explicit user reauthorization.
- Do not borrow Thunderbird's or another application's public client identity.

ImapFlow and Nodemailer accept valid access tokens, but ImapFlow does not refresh
them for us. Token lifecycle code is therefore a first-class module, not an
afterthought hidden in a UI login button.

## Provider constraints to prove before implementation

### Outlook / Microsoft 365

- Use current Microsoft Entra endpoints and delegated mailbox scopes.
- IMAP requires `https://outlook.office.com/IMAP.AccessAsUser.All`.
- SMTP requires `https://outlook.office.com/SMTP.Send`.
- Include `offline_access` for refresh tokens.
- Select account types deliberately for personal versus work/school accounts.
- Verify app-registration availability for the intended account/tenant.
- Test token refresh and SMTP separately; a token can contain IMAP access but lack
  SMTP permission.
- SMTP AUTH must be enabled where the tenant exposes that control.

### Gmail

- IMAP/SMTP OAuth requires the full `https://mail.google.com/` scope.
- That is a restricted Google scope, not merely a sign-in scope.
- External apps in **Testing** have test-user restrictions and authorizations that
  expire after seven days. Production/restricted-scope verification can be
  substantial work.
- Decide whether this is acceptable before promising durable Gmail support.

Built-in Outlook/Gmail support does not eliminate provider registration, consent,
verification, or policy restrictions.

## Security baseline

- Allow only built-in provider hosts initially; do not accept arbitrary server
  URLs in the first version.
- Keep certificate verification enabled for OAuth, IMAP, and SMTP.
- Use secure, HttpOnly, SameSite cookies and protect all mutations against CSRF.
- Sanitize HTML mail and consider a sandboxed iframe. Block remote images and
  external content by default.
- Do not log passwords, tokens, full email bodies, or attachment contents.
- Limit attachment size, request duration, folder/page size, and concurrent mail
  connections per user.
- Provide a clear disconnect action that removes local token material.
- Keep database and token-encryption backups protected as sensitive data.

## MVP scope

1. Local admin/user login and independent sessions.
2. Account list and provider connection/disconnection.
3. One Outlook mailbox connected using Modern Auth.
4. Folder list, paged message list, and safe message reading.
5. Plain-text compose/send through the selected account.
6. A second mailbox and a second local user proving account isolation.
7. Token refresh verified after access-token expiry.
8. Backup and restore tests for both SQLite and MySQL/TiDB, including token
   decryption after recovery.

### Explicit non-goals

- Full mailbox synchronization or offline search index.
- AI features, native mobile applications, federation, or high availability.
- Contacts, calendar, files, PGP, EWS/JMAP, and arbitrary custom servers initially.
- IMAP IDLE/background workers until on-demand behavior is proven.
- Production-grade support guarantees for every provider.

## Evaluation sequence and stop conditions

### Phase 0: provider proof

Before selecting the final UI, prove one Outlook test account end to end:

1. Register the Microsoft application and obtain consent.
2. Complete authorization with state and PKCE.
3. Read a folder through an ImapFlow adapter in the core server boundary.
4. Send a message through a Nodemailer adapter using the SMTP scope.
5. Refresh the token and repeat both operations.
6. Revoke authorization and confirm the failure becomes a clear disconnected state.

Stop or revise the plan if app registration, consent, scope policy, or refresh
cannot be made reliable. Do not compensate by silently falling back to Basic Auth.

### Phase 1: minimal application

Build local users, account ownership, the token vault, and the provider proof into
one TanStack Start service in `apps/web`. Use a simple layout rather than importing
a full dashboard.

### Phase 2: useful mail workflow

Add mailbox browsing, safe reading, sending, a second account, unified views, and
basic responsive behavior. Measure before adding cache or background workers.

### Phase 3: homelab deployment

- One replica on `center` behind `https://mail.blackpink.io`.
- Either SQLite on a backed-up local-path PVC or the existing TiDB endpoint with
  a dedicated `lan_mail` database/account. Back up either choice.
- Provider secrets, database credentials, and token-encryption key from
  Kubernetes Secrets.
- Existing shared Gateway and TLS.
- Health checks, resource limits, and an upgrade/rollback procedure.

## Decision points after the prototype

- Continue with TanStack Start and Rsbuild unless the implemented UI exposes a
  material limitation.
- Start the OpenTUI client only after the shared contracts and web provider proof
  are stable; do not duplicate OAuth or mail behavior in the terminal app.
- Select SQLite or MySQL/TiDB per installation without changing account/OAuth
  logic; require migration and restore tests for both paths.
- Keep local authentication or add Casdoor later as a separate local login layer.
- Add Gmail only after its restricted-scope/testing strategy is accepted.
- Add custom IMAP/SMTP providers only with host/SSRF controls and provider tests.
- Add background sync, Markdown composition, contacts, or search only after the
  minimal client is reliable and backed up.

## References

- [ImapFlow OAuth2 configuration](https://imapflow.com/docs/guides/configuration/)
- [Nodemailer OAuth2](https://nodemailer.com/smtp/oauth2)
- [Microsoft OAuth for IMAP/POP/SMTP](https://learn.microsoft.com/en-us/exchange/client-developer/legacy-protocols/how-to-authenticate-an-imap-pop-smtp-application-by-using-oauth)
- [Drizzle ORM documentation](https://orm.drizzle.team/docs/overview)
- [Drizzle with MySQL](https://orm.drizzle.team/docs/get-started-mysql)
- [Drizzle with SQLite](https://orm.drizzle.team/docs/get-started-sqlite)
- [Create T3 App](https://github.com/t3-oss/create-t3-app)
- [Next Shadcn Dashboard Starter](https://github.com/Kiranism/next-shadcn-dashboard-starter)
- [TanStack CLI](https://github.com/TanStack/cli)
- [Next Email Client](https://github.com/leerob/next-email-client)
- [Mail0](https://github.com/Mail-0/Zero)
