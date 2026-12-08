# `@lan-mail/email-core`

Shared mail contracts for the web app and future clients.

The package currently exposes only the browser-safe `MailAccount` metadata type.
Cloud-provider definitions, OAuth helpers, protocol clients, and persistence have
been removed intentionally.

```text
apps/web ───────┐
                ├──> packages/email-core
apps/tui ───────┘
```

Apps may depend on core; core must not import an app or UI framework. Future
IMAP/SMTP, credential-encryption, and Drizzle repository code must use explicit
server-only boundaries. Public account metadata must not expose server addresses,
usernames, passwords, encrypted credential envelopes, or database records.

## Verify

```bash
bun --filter @lan-mail/email-core typecheck
```

Add focused Bun tests with the first implemented behavior rather than retaining
provider-specific test scaffolding.
