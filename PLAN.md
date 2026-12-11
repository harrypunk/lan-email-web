# LAN Mail: lightweight modern webmail plan

**Status: core IMAP/SMTP, encrypted account persistence, Casdoor login, account management, and working mailbox workflows are implemented. The focused webmail and user-level multi-account phases are implemented: responsive panes, collapsible per-account folders, sanitized HTML/plain-text reading, click-to-load images, and dropdown-selected source accounts. Integration tests pass; real-browser multi-account smoke testing and TiDB itself remain unproven.**
**Release baseline: v1.0.0**
**Date: 2026-12-11**

## Goal

Build a small, self-contained email client for a home LAN:

- Independent local users and sessions through the existing Casdoor service.
- Multiple user-configured IMAP/SMTP accounts per local user.
- A modern, responsive, full-width browser UI informed by the familiar layouts of Gmail and desktop Outlook.
- On-demand mailbox access rather than a full synchronization engine.
- One small K3s deployment using Bun.

The project values a polished, understandable frontend and a small server core. It
does not attempt to replicate Himalaya, Thunderbird, or a complete provider ecosystem.

## Explicit non-goals

- Built-in Gmail, Outlook, Microsoft 365, or other cloud-provider integrations.
- Cloud mailbox OAuth/OIDC, provider app registration, token refresh, or token
  vaults. Local Casdoor authentication is separate and remains in scope.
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
| SMTP | Nodemailer | Plain-text sending with implicit TLS or explicit trusted-LAN plaintext |
| Local data | Drizzle ORM with `bun:sqlite` and MySQL/TiDB adapters | One repository interface supporting embedded SQLite and existing homelab TiDB |
| Local identity | Casdoor behind an authentication interface | Reuse existing homelab SSO without coupling mail accounts to an identity provider |
| Terminal UI | OpenTUI later | Separate client consuming the same core contracts |

Pin stable versions and use the Bun lockfile. Do not add authentication, ORM, or
mail libraries until the corresponding increment needs them.

## Architecture

```text
Browser UI
  └── TanStack Start server functions/API
        ├── Casdoor-backed local identity and per-user ownership checks
        ├── Drizzle repositories (embedded SQLite or existing homelab TiDB)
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

- Expose account behavior through repository interfaces; handlers and mail clients
  must not depend on a concrete database.
- Provide an embedded SQLite implementation through `bun:sqlite` and a
  MySQL-compatible implementation for the existing homelab TiDB service.
- Use portable IDs, explicit column types, indexes, nullability, and UTC timestamps.
- Commit separate reviewed SQLite and MySQL/TiDB migrations.
- Run integration tests against SQLite and real TiDB before combining repository
  changes with application workflows.
- Run migrations deliberately with backup/rollback procedures, not implicitly on
  every application start.
- Backup database contents and the credential-encryption key together.

## Security baseline

- Keep certificate verification enabled for IMAP and SMTP.
- Encrypt stored passwords/app passwords with a stable operator-supplied key.
- Never log credentials, full message bodies, or attachment contents.
- Use secure HttpOnly SameSite cookies and CSRF protection for mutations.
- Validate Casdoor OIDC state, nonce, issuer, and local user mapping through the
  authentication interface; do not mix mailbox credentials with SSO tokens.
- Let authenticated homelab users configure IMAP/SMTP hosts without building an
  allowlist or SSRF-policy framework. Mail operations still require ownership.
- Render plain text or tightly sanitized, allowlisted HTML. Never inject raw message
  HTML; strip scripts, forms, event handlers, embedded documents, and other active
  content. Do not add attachments as part of HTML rendering.
- Replace images with inert placeholders by default. Load or reveal an image only
  after an explicit click; reading a message must never automatically request remote
  content or leak that action to a sender.
- Limit request duration, page size, message source size, and concurrent connections.
- Provide account removal that deletes local credential material.

## Current progress

### Implemented

- Bun workspace boundaries, data-only client rendering, route-level code splitting,
  and small pure views separated from data-owning page containers.
- Native Promise-based IMAP/SMTP flows with validation, verified TLS or explicit
  trusted-LAN plaintext, bounded timeouts, and sanitized errors.
- Real-server proofs for IMAP/SMTP authentication, folder listing, newest-first
  message pages, bounded plain-text reading, and plain-text SMTP sending.
- Encrypted account credentials, explicit account provisioning/removal, and
  ownership-checked application services connecting accounts to protocol operations.
- SQLite and MySQL-compatible Drizzle repositories with deliberate migrations;
  live MySQL-compatible repository behavior passes.
- Generic OIDC/Casdoor login, PKCE callback validation, local users and sessions,
  logout, and a successful real browser login/callback proof.
- Real account list/create/delete workflows with confirmation, selection, and cache
  invalidation.
- A full-width, responsive three-pane webmail UI with collapsible folders for every
  owned account, lazy per-account folder queries, pagination, compose in the reading
  pane, loading/error states, and account-scoped query invalidation.
- `/mailbox` uses validated account/folder search selection. Compose has an independent
  source-account dropdown, and sends use the selected owned account's server-derived
  sender and SMTP connection. Legacy account URLs redirect to the user-level workspace.
- Bounded message reads return plain text and an optional HTML alternative. The pure
  body renderer applies a strict allowlist, secures links, and keeps remote images
  out of the DOM until each is explicitly approved.
- Storybook component coverage, mocked-fetch page integration tests, core protocol
  and repository tests, and verified production builds.

### Remaining validation and limitations

- Browser account provisioning and mailbox operations still need a final local smoke
  test using a valid Base64-encoded 32-byte `LAN_MAIL_CREDENTIAL_KEY`, including two
  accounts, independent source selection, HTML reading, and image blocking.
- TiDB itself still needs a live parity proof; the MySQL-compatible proof does not
  establish every TiDB behavior.
- The existing live read proof predates HTML alternatives; rerun it with a real HTML
  message to prove provider/mailparser interoperability without printing content.
- Attachments, offline behavior, background synchronization, and custom CA trust are
  outside this phase.
- Two-user isolation, backup/restore, health checks, resource limits, and the K3s
  deployment still need their final proofs.

## Implemented phase: user-level multi-account mailbox

The following design is implemented with component and mocked-fetch integration tests;
the real-browser proof remains pending.

A Casdoor identity creates or resolves one LAN Mail local user. That identity is not an
email account and must never supply SMTP sender or server credentials implicitly. Each
local user can explicitly provision multiple IMAP/SMTP accounts (one-to-many), then use
them together in one mailbox workspace like macOS Mail or desktop Outlook. Existing
repositories, ownership checks, and account-scoped protocol services already provide the
required boundary; no schema, credential-format, or identity migration is needed.

1. **Build the collapsible multi-account sidebar as a pure view first.**
   - Replace the single-account rail with an `AccountFolderTreeView` that receives every
     owned public `MailAccount` and a separate folders state for each account. Never
     include credentials or server settings.
   - Render every account as a labeled section with a chevron button using
     `aria-expanded`/`aria-controls`. Expanding or collapsing an account is a local UI
     command, not account switching or an identity operation.
   - Nest folders beneath their owning account. Keep independent loading, empty, error,
     refresh, and retry states per account; one provider failure must not hide other
     accounts or folders.
   - Select a folder through a semantic link containing both account ID and folder path.
     Mark only the active folder with `aria-current="page"`; account expansion and active
     folder selection remain independent.
   - Add Storybook stories for one account, several accounts, independently collapsed
     sections, long addresses, and per-account failures. Test expansion callbacks and
     folder destinations before wiring the page.

2. **Add explicit source-account selection to the pure compose view.**
   - Add a required **From** dropdown populated with every owned account's public ID and
     email. It is independent of the currently expanded or selected sidebar account.
   - Default to the account associated with the current folder when compose opens, while
     allowing the user to choose any owned account before sending.
   - Include the selected source account ID in the page-level compose state, but keep it
     out of the provider-neutral `MailComposition` body. Disable the dropdown while
     sending and preserve the entered draft if only the source account changes.
   - Test default selection, changing source without losing recipients/subject/text,
     disabled sending state, and removal/unavailability of the selected source.

3. **Wire one persistent user-level mailbox workspace.**
   - Move from the account-specific `/mailbox/$accountId` workspace to `/mailbox` with
     validated optional search parameters for the selected account/folder. Keep a typed
     redirect from old account-specific mailbox links for existing bookmarks. `/`
     redirects authenticated users to `/mailbox`, not to an arbitrary first account.
   - Keep the sidebar mounted while folders, messages, reader, and compose change. Do
     not key or remount the whole page by account ID. Expansion state, selected folder,
     reader state, and source-account selection are separate container state.
   - Load account folders on demand when expanded, using the existing account-scoped
     query functions (for example, `useQueries` with `enabled` per expanded account).
     Automatically expand the selected folder's account; do not eagerly connect to every
     provider on initial page load.
   - Message pages and reads use the selected folder's owning account. Compose/send uses
     the dropdown's source account ID, regardless of which folder is open. The server
     continues to derive the actual From address and SMTP connection from that owned
     account record rather than trusting a browser-provided sender address.
   - After sending, invalidate only the source account's relevant message queries. After
     account removal, prune its expansion/selection/source state and choose a valid
     remaining folder/source or a clear empty state. Logout still clears all private
     queries and drafts.

4. **Prove multi-account behavior and isolation.**
   - Extend mocked-fetch page tests with at least two accounts: expand/collapse them
     independently, load folders only when requested, open folders from each, and retain
     the other account's sidebar state.
   - Verify message/read requests always use the selected folder's owner and send requests
     use the dropdown-selected source account. Check correct sender selection and
     invalidation without exposing account credentials.
   - Verify a draft survives changing only the source dropdown, while a removed source
     cannot send. Ensure message content and per-message image approval cannot leak into
     a different account/folder selection.
   - Browser-proof account creation, per-account folder expansion, cross-account reading,
     and sending from each selected source. Repeat with a second Casdoor user where
     possible to prove that one user's accounts never appear for another user.
   - Keep the existing one-account-at-a-time IMAP read/send operations. A unified inbox,
     merged message list/search, background synchronization, and cross-account move or
     drag/drop are not part of this phase.

## Completed phase: focused webmail experience

These three reviewed increments are implemented. They preserve the working APIs,
ownership checks, account workflows, and query/mutation behavior.

1. **Simplify the front page and navigation.**
   - Show only one **OpenID login** button on the logged-out front page. Remove all
     other copy, navigation, marketing, implementation details, status panels, setup
     instructions, and decorative content.
   - If a local session already exists, redirect the front page to the appropriate
     owned mailbox instead of showing the login screen. Keep protected-route
     authentication and fresh-login behavior intact.
   - Remove explanatory or redundant content from account and mailbox pages. Retain
     only useful navigation and actions such as accounts, mailbox, compose, and logout.
   - Cover logged-in redirect, logged-out login, and callback/logout regressions with
     focused route tests.

2. **Build a full-width Gmail/Outlook-style mailbox.**
   - Use familiar webmail organization: a folder/account rail with compose, a message
     list, and a reading pane. Use desktop Outlook and Gmail as layout references,
     not as provider integrations or pixel-for-pixel templates.
   - Make the application shell and mailbox fill the available viewport width with
     flex layouts. Remove constrained centered containers, decorative cards, and
     unnecessary headings; use `min-width: 0` and flexible panes so long message
     metadata and content do not force horizontal page overflow.
   - Keep folder navigation and message selection efficient, make reading the primary
     task, and present compose without losing mailbox context.
   - Adapt the panes deliberately on narrow screens rather than squeezing three
     columns together. Preserve usable loading, empty, error, pagination, and sending
     states.
   - Implement the design through small pure components and Storybook stories; keep
     fetching and mutations in the existing containers. Test navigation, selection,
     compose, and responsive interaction behavior.

3. **Render safe HTML and plain-text bodies with on-demand images.**
   - Extend the bounded IMAP read path and browser-safe message contract to return
     supported HTML and plain-text body alternatives without exposing raw source,
     attachments, credentials, or provider responses. Prefer HTML when available and
     retain plain text as a readable fallback.
   - Sanitize extracted HTML with an established, maintained allowlist sanitizer
     before rendering. Permit basic message formatting and safe links, but remove
     scripts, forms, event handlers, embedded/active content, dangerous URLs, and
     CSS capable of escaping or obscuring the application UI.
   - Render sanitized HTML in an isolated message-body region and render plain text
     with preserved whitespace. Attachments remain excluded from this increment.
   - Replace every image with an explicit placeholder. Only load/reveal that image
     after the reader clicks it; never automatically fetch remote images or other
     remote content. Make the privacy consequence clear at the point of interaction.
   - Add adversarial sanitizer tests and component tests proving that active content
     cannot execute and images do not load before a click. Retain the existing source
     size, timeout, ownership, and cleanup limits.

### Following validation

Complete the credential-key browser smoke test, including collapsible folders,
source-account selection, HTML reading, and image blocking, and rerun the live read proof
with an HTML message. Then complete the TiDB-specific parity proof, two-user isolation,
backup/restore, health checks, resource limits, and one-replica K3s deployment alongside
Casdoor.

### Single next increment

Configure a valid local credential key and browser-proof account creation plus two-account
folder expansion, reading, source-selected sending, HTML rendering, and image blocking.
Do not print credentials or message content. Review any focused fix separately before
TiDB and deployment hardening.

## Deferred features

- Custom CA or private-certificate trust for self-signed/private homelab mail
  servers. The first edition requires certificates already trusted by Bun. Do not
  add custom keystore workflows or disable certificate/hostname verification merely
  to make the GreenMail proof pass.
- Attachments, background synchronization, and offline indexes remain outside the
  first edition. Safe HTML/plain-text rendering and explicit click-to-load images
  are included only in the focused webmail phase above.

## References

- [ImapFlow configuration](https://imapflow.com/docs/guides/configuration/)
- [Nodemailer SMTP transport](https://nodemailer.com/smtp/)
- [Drizzle ORM](https://orm.drizzle.team/docs/overview)
- [Drizzle Bun SQLite](https://orm.drizzle.team/docs/get-started-sqlite#bun-sqlite)
- [Drizzle MySQL](https://orm.drizzle.team/docs/get-started-mysql)
- [TanStack Start](https://tanstack.com/start/latest)
- [Casdoor documentation](https://casdoor.org/docs/overview)
- [`openid-client` for Casdoor OIDC](https://github.com/panva/openid-client)
