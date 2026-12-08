# `@lan-mail/email-core`

Shared mail contracts for the web app and future clients.

The package exposes browser-safe `MailAccount` metadata at its root and a separate
`@lan-mail/email-core/server` entry for IMAP and SMTP authentication verification. Cloud-provider
definitions and OAuth helpers have been removed intentionally.

```text
apps/web ───────┐
                ├──> packages/email-core
apps/tui ───────┘
```

Apps may depend on core; core must not import an app or UI framework. Future
credential-encryption, mailbox operations, and Drizzle repository code must use
explicit server-only boundaries. Public account metadata must not expose server addresses,
usernames, passwords, encrypted credential envelopes, or database records.

## Verify

```bash
bun --filter @lan-mail/email-core test
bun --filter @lan-mail/email-core typecheck
```

Add focused Bun tests alongside each implemented behavior. The IMAP and SMTP test
suites check authentication options, cleanup, and credential-safe failures without
opening real network connections. Authentication returns an explicit `Result`;
domain failures are values rather than thrown exceptions.
