# `@lan-mail/web`

TanStack Start web application built with Rsbuild, React, and Tailwind CSS.
The root route defaults to `ssr: "data-only"`: server loaders/server functions supply
data and child route components render in the browser. The document shell remains
minimal, with the header, footer, and page UI in the client-only root component. Use `ssr: false` on a child route when its loader also requires browser APIs.
Because SSR options can only become more restrictive through inheritance,
`ssr: true` cannot re-enable full SSR below the `data-only` root. Theme initialization is handled in React without an inline
bootstrap script.

Run from the repository root with `bun run dev`, or target this package directly:

```bash
bun --filter @lan-mail/web dev
bun --filter @lan-mail/web typecheck
bun --filter @lan-mail/web build
```

Shared browser-safe mail contracts come from `@lan-mail/email-core`. Future
shared Node-only provider implementations can be imported from an explicit
server-only core entry point. OAuth callbacks and local HTTP/session adapters
belong here; provider credentials, token storage, database repositories, and
IMAP/SMTP clients must never enter browser bundles.
