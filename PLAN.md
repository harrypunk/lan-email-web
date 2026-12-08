# LAN Mail: lightweight modern webmail plan

**Status: cloud-provider and OAuth work has been removed. The repository contains the monorepo/web scaffold only; IMAP, SMTP, persistence, and local authentication are not implemented.**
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
root export. Future IMAP/SMTP, credential, and repository code must have explicit
server-only boundaries and must never enter browser bundles.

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

## Incremental implementation sequence

1. Review and commit the removal of cloud-provider/OAuth work.
2. Define minimal generic connection contracts and a small SQLite repository.
3. Prove one IMAP connection: folders, a paged message list, and safe reading.
4. Add plain-text SMTP send through the same owned account.
5. Add MySQL/TiDB repository and migration parity tests.
6. Build local login, account settings, and the modern mailbox UI.
7. Prove a second account and second local user cannot access each other's data.
8. Add backup, restore, health checks, and one-replica homelab deployment.

Each step should produce a focused diff for review before commit. Do not combine
protocol, persistence, and frontend implementation into one large increment.

## References

- [ImapFlow configuration](https://imapflow.com/docs/guides/configuration/)
- [Nodemailer SMTP transport](https://nodemailer.com/smtp/)
- [Drizzle ORM](https://orm.drizzle.team/docs/overview)
- [Drizzle Bun SQLite](https://orm.drizzle.team/docs/get-started-sqlite#bun-sqlite)
- [Drizzle MySQL](https://orm.drizzle.team/docs/get-started-mysql)
- [TanStack Start](https://tanstack.com/start/latest)
