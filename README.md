# LAN Mail

A lightweight, self-hosted email client for a home LAN. This repository is a Bun
workspace monorepo using TanStack Start for the web application, with an OpenTUI
client reserved for later.

> **Current status:** the headless Microsoft authorization-code/PKCE adapter and
> flow tests are implemented. Token persistence, validated mailbox identity,
> IMAP/SMTP, local authentication, and mailbox workflows are not implemented yet.
> See [`PLAN.md`](./PLAN.md) for the security-first implementation plan.

## Workspaces

```text
.
├── apps
│   ├── web                  # @lan-mail/web — TanStack Start + Rsbuild + Tailwind
│   └── tui                  # @lan-mail/tui — empty OpenTUI placeholder
├── packages
│   └── email-core           # @lan-mail/email-core — shared, platform-independent contracts
├── biome.json
├── package.json             # workspace scripts and shared tooling
└── tsconfig.json            # shared strict TypeScript defaults
```

Dependency direction is always **app → email-core**. Core must not import React,
TanStack Start, OpenTUI, or app-specific HTTP/session code. The root core export
is browser-safe; shared Node-only mail implementations should later be exposed
through `@lan-mail/email-core/server`, never through that root export. OAuth
secrets, refresh tokens, database code, and IMAP/SMTP socket code must remain in
server-only modules and out of public account types.

## Rendering model

The web root route sets `ssr: "data-only"` in
`apps/web/src/routes/__root.tsx`, and child routes inherit that mode.
Server-compatible loaders and server functions can supply route data, while the
application UI—including the header and footer—renders in the browser instead of
being emitted as fully SSR HTML. The server still returns a minimal HTML document
shell, serialized router data, and TanStack's client bootstrap scripts;
`data-only` is not a JSON-only transport.
Child routes inherit this mode. They can use `ssr: false` when both their loader
and component belong in the browser, but `ssr: true` cannot re-enable full SSR
beneath a `data-only` parent. Enabling full SSR for selected subtrees would require
a less restrictive parent route instead of the current app-wide client UI default.

The theme preference is applied by the existing React `ThemeToggle` effect after
client startup. There is no inline theme bootstrap script; the tradeoff is a
possible brief system-theme flash before the saved preference is applied.

## Develop

Requirements: Bun and a runtime capable of normal Node.js network sockets for
future IMAP/SMTP support.

```bash
bun install
bun run dev
```

The web app runs at <http://localhost:3000>. The root `dev` script selects only
`@lan-mail/web`, so the TUI placeholder is not started.

## Verify and build

```bash
bun run test        # headless core OAuth tests
bun run typecheck   # core and web
bun run check       # Biome lint/format checks
bun run build       # production web build
bun run start       # serve the production web build
```

To target one workspace directly:

```bash
bun --filter @lan-mail/email-core typecheck
bun --filter @lan-mail/web dev
```

## Next implementation step

Exercise the current Microsoft adapter against a real test app registration:
authorization, callback exchange, refresh, and revoked consent. Then continue the
remaining Phase 0 proof with separate IMAP and SMTP adapters. Before persistent
mailbox use, add validated provider identity, durable atomic OAuth transactions,
and an encrypted token vault. Keep these as reviewable core increments rather than
coupling them to the frontend.
