# LAN Mail

A lightweight, self-hosted email client for a home LAN. This Bun workspace
monorepo uses TanStack Start for the web application, with an OpenTUI client
reserved for later.

> **Current status — v1.1.0:** core IMAP/SMTP, encrypted persistence, local identity, and web
> server APIs are implemented. Real authentication, folder, message-page, bounded-read,
> send, Casdoor browser-login, and multi-account browser smoke proofs have passed. The
> browser UI includes focused OpenID login, real account management, and a responsive
> full-width multi-account mailbox with collapsible folders, source-selected sending,
> sanitized HTML/plain-text reading, and click-to-load images. TiDB-specific parity
> remains. See [`PLAN.md`](./PLAN.md).

## Direction

- Build a modern, responsive mail UI rather than a provider-management platform.
- Support user-configured standard IMAP/SMTP accounts.
- Keep local users and account ownership isolated.
- Use Drizzle with Bun SQLite initially and MySQL/TiDB through separate adapters.
- Fetch mail on demand; do not build a background sync engine.

There are no built-in Gmail, Outlook, Microsoft 365, cloud-mailbox OAuth/OIDC, Graph,
EWS, or JMAP integrations. Local Casdoor SSO through the generic OIDC adapter is
separate from mailbox authentication.

## Workspaces

```text
.
├── apps
│   ├── web                  # @lan-mail/web — TanStack Start + Rsbuild + Tailwind
│   └── tui                  # @lan-mail/tui — empty OpenTUI placeholder
├── packages
│   └── email-core           # @lan-mail/email-core — shared account contracts
├── biome.json
├── package.json             # workspace scripts and shared tooling
└── tsconfig.json            # shared strict TypeScript defaults
```

Dependency direction is always **app → email-core**. Core must not import React,
TanStack Start, OpenTUI, or app-specific HTTP/session code. Browser-safe account
contracts use the root core export. Future credentials, database repositories,
and IMAP/SMTP code must remain behind explicit server-only boundaries.

Nearby modules use simple relative imports. Web uses `#/*` for cross-folder app
imports, and every app uses `@lan-mail/email-core` or its explicit `/server` export
across the workspace boundary. Core does not need a package-internal path alias.

Bun is the only application runtime. Container images use Bun directly; Node
compatibility is out of scope.

## Rendering model

The web root route sets `ssr: "data-only"` in
`apps/web/src/routes/__root.tsx`, and child routes inherit that mode. Application
UI renders in the browser while server-compatible loaders/functions supply data.
The server still returns a minimal HTML shell and TanStack bootstrap scripts;
`data-only` is not a JSON-only transport.

Child routes can use `ssr: false` for browser-only loaders, but cannot use
`ssr: true` to re-enable full SSR beneath the data-only root. Theme state is
applied by React after startup without an inline bootstrap script.

## Develop

```bash
cp .env.example .env.local
# Edit .env.local locally, then run Bun commands from the repository root.
bun install
bun run dev
```

The web app runs at <http://localhost:3000>. The root `dev` script selects only
`@lan-mail/web`, so the TUI placeholder is not started. Bun loads the root
`.env.local`; that file and other local env variants are ignored by Git. The committed
`.env.example` contains placeholders only. Configure a valid OIDC issuer, client ID,
and matching redirect URI before making application requests; the server intentionally
rejects incomplete identity configuration. Rsbuild and srvx are invoked directly with
Bun in both development and production scripts, without Node compatibility flags.

Normal application use and automated tests need no live-mail settings. Optional
IMAP/SMTP interoperability proofs use `.env.proof.local`, copied from
`.env.proof.example`; see the [`email-core` proof documentation](./packages/email-core/README.md#real-server-smoke-test).

## Verify and build

```bash
bun run test        # core and web tests
bun run typecheck   # core and web
bun run check       # Biome lint/format checks
bun run build       # production web build
bun run build:storybook # static isolated-component build
bun run storybook   # isolated component development on port 6006
bun run start       # serve the production web build
```

To target one workspace directly:

```bash
bun --filter @lan-mail/email-core typecheck
bun --filter @lan-mail/web dev
```

## Docker deployment

Build the Bun Alpine production image and tag both the release and `latest`:

```bash
make image
# Override the repository or release when needed:
make image IMAGE=registry.example.lan/lan-mail VERSION=1.1.0
```

The image includes the deliberate migration runner and leaves persistence selection to
`LAN_MAIL_DATABASE_URL`; it does not choose a database vendor or apply migrations
automatically. See the [Docker deployment guide](./docs/docker-deployment.md) for
OIDC/HTTPS configuration, migrations, backups, and upgrades. Health probes, security
context, storage, resource limits, and other runtime capabilities belong in Kubernetes
configuration.

## Next validation area

The user-level multi-account mailbox and its browser smoke proof are complete. Next
complete TiDB parity, two-user isolation, and deployment hardening. See `PLAN.md` for
the full sequence.
