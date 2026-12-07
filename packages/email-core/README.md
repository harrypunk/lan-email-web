# `@lan-mail/email-core`

Platform-independent mail contracts shared by the web app and future clients.

The package currently contains account types and provider metadata. It has no
runtime dependencies and does not perform network, storage, or token-vault work.
Future shared IMAP/SMTP, OAuth, and token-vault implementations should live
behind a separate `@lan-mail/email-core/server` export. That keeps Node socket
and credential code reusable by the web server and TUI without including it in
browser bundles.

## Dependency direction

```text
apps/web ───────┐
                ├──> packages/email-core
apps/tui ───────┘
```

UI packages may depend on core. Core must not import React, TanStack Start,
OpenTUI, or application server code. Keep OAuth client secrets, refresh tokens,
and other credentials out of the public account types exported here.
