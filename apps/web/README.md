# `@lan-mail/web`

TanStack Start web application built with Rsbuild, React, and Tailwind CSS.
The root route uses `ssr: "data-only"`: server loaders/functions supply data and
application UI renders in the browser. The document shell remains minimal, with
the header, footer, and page UI in the client-only root component. Child routes
can use `ssr: false` for browser-only loaders, but cannot restore full SSR beneath
the data-only root.

Run from the repository root with `bun run dev`, or target this package directly:

```bash
bun --filter @lan-mail/web dev
bun --filter @lan-mail/web typecheck
bun --filter @lan-mail/web build
```

Shared browser-safe account contracts come from `@lan-mail/email-core`. Future
IMAP/SMTP clients, credential storage, and Drizzle repositories must run only in
Bun server modules and must never enter browser bundles.

`createAuthHandlers()` wraps the `AuthSessionService` interface with login redirect,
callback cookie creation, and logout deletion/clearing. The handlers are tested with
a fake identity service; environment/database wiring and route files are separate.

`getAuthHandlers()` lazily wires those handlers to the generic OIDC provider and
SQLite-backed user/session services. Configuration uses Bun environment variables:

```text
OIDC_ISSUER
OIDC_CLIENT_ID
OIDC_CLIENT_SECRET        # optional for public clients
OIDC_REDIRECT_URI
LAN_MAIL_SQLITE_PATH      # defaults to ./lan-mail.db
```

Run the reviewed SQLite migration command before starting against a new database.
The factory never applies migrations automatically.

Server routes delegate to those handlers without containing protocol logic:

```text
GET  /auth/login
GET  /auth/oidc/callback
POST /auth/logout
```
