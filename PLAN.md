# LAN Mail: lightweight modern webmail plan

**Status: core IMAP/SMTP foundations, SQLite account persistence, and initial MySQL/TiDB migration generation are implemented. Real server interoperability, credential storage, local authentication, application workflows, and mailbox UI remain incomplete.**
**Date: 2026-12-08**

## Goal

Build a small, self-contained email client for a home LAN:

- Independent local users and sessions.
- Multiple user-configured IMAP/SMTP accounts per local user.
- A modern, responsive browser UI inspired by macOS Mail and desktop Outlook.
- On-demand mailbox access rather than a full synchronization engine.
- One small K3s deployment using Bun.

The project values a polished, understandable frontend and a small server core. It
does not attempt to replicate Himalaya, Thunderbird, or a complete provider ecosystem.

## Explicit non-goals

- Built-in Gmail, Outlook, Microsoft 365, or other cloud-provider integrations.
- OAuth2/OIDC/SSO, provider app registration, token refresh, or token vaults.
- Microsoft Graph, EWS, JMAP, or provider-specific APIs.
- Full mailbox synchronization, offline search indexes, or background IMAP IDLE.
- Contacts, calendar, AI, PGP, native mobile apps, federation, or high availability.

A user may connect to any server that supports the implemented standard IMAP/SMTP
behavior, but the application will not contain provider-specific setup flows.

## Project structure

```text
apps/
  web/                 TanStack Start, React, Rsbuild, and Tailwind CSS
  tui/                 Empty OpenTUI placeholder; no implementation yet
packages/
  email-core/          Shared account contracts and future mail use cases
```

Dependency direction is **app → email-core**. Core must not import React,
TanStack Start, or OpenTUI. Browser-safe account contracts stay in the package's
root export. Server-only IMAP/SMTP, credential, and repository code must have
explicit boundaries and must never enter browser bundles.

Bun is the only application runtime. Production container images will use Bun
directly; a separate Node compatibility target is out of scope.

## Rendering and frontend direction

The web root route uses `ssr: "data-only"`, inherited by child routes. Server
loaders/functions provide data while application UI renders in the browser. The
server still emits a minimal document shell and TanStack bootstrap payload.
Routes needing browser-only loaders can use `ssr: false`; child routes cannot
re-enable full SSR beneath the data-only root.

Prioritize a focused three-pane mail layout, responsive behavior, account/folder
navigation, safe reading, and plain-text compose. Build these from small components
rather than importing a large dashboard or cloud-provider template.

## Recommended stack

| Area | Choice | Reason |
|------|--------|--------|
| Runtime | Bun only | One runtime for development, tests, and container images |
| Web | TanStack Start + React + Rsbuild | Typed routing, server functions, and client-rendered UI |
| UI | Tailwind CSS | Small custom interface without a heavy admin framework |
| Shared core | `@lan-mail/email-core` | Reusable contracts and mail behavior across future clients |
| IMAP | ImapFlow | Standard IMAP with TLS and normal TCP sockets |
| SMTP | Nodemailer | Plain-text sending with TLS/STARTTLS |
| Local data | Drizzle ORM with `bun:sqlite` and MySQL/TiDB adapters | Portable repositories and deliberate migrations |
| Terminal UI | OpenTUI later | Separate client consuming the same core contracts |

Pin stable versions and use the Bun lockfile. Do not add authentication, ORM, or
mail libraries until the corresponding increment needs them.

## Architecture

```text
Browser UI
  └── TanStack Start server functions/API
        ├── Local sessions and per-user ownership checks
        ├── Drizzle repositories (SQLite or MySQL/TiDB)
        ├── Encrypted account credentials
        ├── ImapFlow for mailbox operations
        └── Nodemailer for SMTP send
              └── User-configured IMAP/SMTP servers
```

Fetch folders and messages on demand. Add no metadata cache or background worker
until measurement shows a need.

## Account and credential boundaries

Every mail operation must verify that the authenticated local user owns the
referenced account ID. Never use only an email address as an ownership check.

Initial account records should contain only portable, explicit fields such as:

```text
id, user_id, email
imap_host, imap_port, imap_tls
smtp_host, smtp_port, smtp_tls
username, encrypted_credential
created_at, updated_at
```

Do not expose this server configuration or credential envelope through the
browser-safe `MailAccount` type. Public account metadata should remain limited to
fields needed by the UI.

## Database portability

- Start with SQLite through Drizzle's Bun SQLite integration.
- Keep queries in repository interfaces rather than HTTP handlers or mail clients.
- Use portable IDs, explicit column types, indexes, nullability, and UTC timestamps.
- Commit separate reviewed SQLite and MySQL migrations.
- Test both SQLite and a real MySQL/TiDB instance before claiming parity.
- Run migrations deliberately with backup/rollback procedures, not implicitly on
  every application start.
- Backup database contents and the credential-encryption key together.

## Security baseline

- Keep certificate verification enabled for IMAP and SMTP.
- Encrypt stored passwords/app passwords with a stable operator-supplied key.
- Never log credentials, full message bodies, or attachment contents.
- Use secure HttpOnly SameSite cookies and CSRF protection for mutations.
- Restrict configurable hosts/ports with an operator-controlled allowlist and
  explicit SSRF protections. Do not allow arbitrary server connections by default.
- Sanitize HTML mail, use a sandboxed reading surface, and block remote content by
  default.
- Limit request duration, page size, attachment size, and concurrent connections.
- Provide account removal that deletes local credential material.

## Current progress

### Implemented

- Bun workspace boundaries, data-only client rendering, and the existing web shell.
- Native Promise-based protocol flow with validation registries, TLS verification,
  bounded timeouts, and sanitized errors.
- IMAP password authentication using ImapFlow verify-only connections.
- SMTP authentication verification using Nodemailer.
- IMAP folder listing with browser-safe folder metadata.
- Bounded, newest-first message metadata pages from read-only folders.
- Plain-text message reading by UID with a 1 MB source limit, no HTML conversion,
  no attachments, and logout/close cleanup.
- Plain-text SMTP sending with recipient/header validation and file/URL access
  disabled.
- A generic real-server authentication smoke script that stores nothing.
- SQLite schema, generated migration, and account repository for create,
  per-user list, and ownership-checked read.
- A MySQL/TiDB schema and generated migration with explicit column widths.
- Twenty-four focused tests across authentication, protocol mapping, sending,
  reading, schema migration, and repository behavior.

### Not implemented or not proven

- No successful live IMAP/SMTP test against a real server yet; mocks do not prove
  Bun/socket interoperability or server compatibility.
- No stored IMAP/SMTP server settings, encrypted passwords, credential key
  management, or account-removal workflow.
- No local users, login, sessions, or application service that connects an owned
  account record to protocol operations.
- No MySQL repository adapter, driver integration, or live MySQL/TiDB parity test.
- No HTML message rendering/sanitization, attachments, or offline behavior.
- No retained mailbox UI, local login UI, or account settings UI. The premature
  static mailbox preview was reverted.

## Upcoming roadmap

1. **Prove real interoperability.** Run the existing generic authentication smoke
   script against a disposable/local IMAP/SMTP test account. Record safe outcomes,
   then test folder listing, message metadata, plain-text reading, and sending.
2. **Complete account persistence.** Add server connection settings, an encrypted
   credential envelope, key-management interfaces, host allowlisting/SSRF controls,
   and account removal without exposing secrets through public types.
3. **Build the application service boundary.** Compose repositories and protocol
   adapters so every operation requires local user ID plus owned account ID. Test
   cross-account and cross-user denial before adding UI.
4. **Add local identity.** Implement local users, password hashing, secure sessions,
   login/logout, and CSRF-safe mutations without introducing cloud SSO.
5. **Prove MySQL/TiDB parity.** Add the driver/repository adapter and run migrations,
   repository behavior, backup, and restore against a real MySQL/TiDB instance.
6. **Build the frontend after core integration.** Add local login, account settings,
   a modern responsive three-pane mailbox, safe plain-text reading, and compose.
   Do not substitute a static preview for working core workflows.
7. **Prove isolation and deployment.** Test two users and multiple accounts, then add
   backup/restore, health checks, resource limits, and one-replica K3s deployment.

### Single next increment

Run the existing `proof:mail-auth` script against a real test server and record the
safe result. If no test server is available, prepare a disposable local test server
as its own reviewed increment. Do not start frontend work before this proof.

Each step should produce a focused diff for review before commit. Do not combine
protocol, persistence, identity, and frontend implementation into one large
increment.

## References

- [ImapFlow configuration](https://imapflow.com/docs/guides/configuration/)
- [Nodemailer SMTP transport](https://nodemailer.com/smtp/)
- [Drizzle ORM](https://orm.drizzle.team/docs/overview)
- [Drizzle Bun SQLite](https://orm.drizzle.team/docs/get-started-sqlite#bun-sqlite)
- [Drizzle MySQL](https://orm.drizzle.team/docs/get-started-mysql)
- [TanStack Start](https://tanstack.com/start/latest)
