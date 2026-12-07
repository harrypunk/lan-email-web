# `@lan-mail/email-core`

Mail contracts shared by the web app and future clients.

## Entry points

- `@lan-mail/email-core` is browser-safe and contains account types plus provider
  metadata.
- `@lan-mail/email-core/server` is the Node/Bun-only entry point. It currently
  implements provider-neutral authorization-code flow orchestration and the
  Microsoft Entra adapter for Outlook/Microsoft 365.

The server implementation has no runtime package dependencies. HTTP, cryptography,
clock, and OAuth transaction storage are replaceable interfaces. A fetch transport,
Web Crypto security adapter, and development-only in-memory transaction store are
provided.

```text
apps/web ───────┐
                ├──> packages/email-core
apps/tui ───────┘
```

UI packages may depend on core. Core must not import React, TanStack Start,
OpenTUI, or application server code. Never import `@lan-mail/email-core/server`
from browser modules: its token types and provider operations are server-only.

## Current boundary

The OAuth increment starts and completes authorization with state and PKCE, and
refreshes Microsoft access tokens. It does **not** persist/encrypt tokens, resolve
or validate mailbox identity, or perform IMAP/SMTP operations. See
[`docs/microsoft-oauth.md`](./docs/microsoft-oauth.md) for usage and security
constraints.

## Verify

```bash
bun --filter @lan-mail/email-core test
bun --filter @lan-mail/email-core typecheck
```
