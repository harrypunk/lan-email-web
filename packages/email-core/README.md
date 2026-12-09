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

## OIDC identity proof

`OidcIdentityProvider` implements the server-side `IdentityProvider` interface
using `openid-client` discovery. It is suitable for the existing Casdoor service
and other compatible OIDC issuers. `beginLogin()` returns an authorization URL and a
separate ten-minute login transaction containing state, nonce, PKCE verifier, and
expiry. Client secrets are not added to the URL. `completeLogin()` rejects expired
transactions and uses the library to validate state, nonce, PKCE, and signed ID-token
claims, returning only subject/email/name. Unit tests use fake discovery plus a real
RSA-signed test token and do not contact an identity provider. Live discovery and
login initialization have passed against the existing Casdoor service; a real
registered-client callback and token exchange remain untested.

Run the non-interactive smoke test without printing the authorization URL or any
transaction values:

```bash
OIDC_ISSUER="https://identity.example.test" \
OIDC_CLIENT_ID="registered-client-id" \
OIDC_REDIRECT_URI="https://mail.example.test/auth/oidc/callback" \
bun run proof:oidc-discovery
```

Discovery and authorization-URL construction do not prove that the client is
registered or that user authentication and callback validation will succeed.

`InMemoryLoginTransactionStore` keeps short-lived login transactions by SHA-256
state hash, stores no raw state, expires them, and consumes them atomically once.
It is intended for the single-process first edition; a restart invalidates pending
logins rather than adding database complexity.

`IdentitySessionService` composes validated OIDC claims, user identity upsert, and
local session creation. `beginLogin()` stores the transaction and returns only the
authorization URL; `completeLogin()` consumes callback state once and rejects
invalid, expired, or replayed transactions before provider validation. It maps users
by provider issuer + subject (never email),
and returns `AuthenticatedSession` with public user metadata plus a newly issued
opaque token. HTTP cookie handling remains a separate boundary.

`createSessionCookie()` and `clearSessionCookie()` implement that boundary using the
`__Host-lan_mail_session` name with `Path=/`, `HttpOnly`, `Secure`, and
`SameSite=Lax`. Creation includes explicit expiry/max-age; clearing expires the same
host-only cookie immediately. No Domain attribute is set.

`readSessionCookie()` reads the host-only cookie from a Request, and
`currentSession()` resolves it through the `SessionReader` interface. Missing or
malformed cookies return `null`; database and other operational failures are not
silently converted to logged-out responses.

## Application service boundary

`AccountProvisioningService` generates the account ID, encrypts the plaintext password
in memory, and calls `createWithConnection()` with only the encrypted envelope. Both
account repositories insert metadata and connection settings in one transaction.
SQLite uses synchronous `.run()` calls inside its transaction so a connection-insert
failure rolls back the account; the live MySQL provision/read path is also tested.
Public results contain only account metadata.

`AccountMailService.verifyImap(accountId, userId)` loads an owned connection,
decrypts its credential in memory, and invokes the IMAP verifier without exposing
passwords publicly. `listFolders()` uses the same private `usingAuthentication()`
path, so ID validation, ownership, and decryption are shared rather than copied
into each mail operation. `listMessages()` accepts only folder/page query data and
merges it with the internally loaded IMAP connection before calling the adapter.
`readMessage()` similarly accepts only folder/UID data for bounded HTML/plain-text reads.
`sendMessage()` accepts recipients, subject, and text, then uses the owned account's
stored email as sender and its SMTP settings through the same ownership boundary.
Tests cover multiple accounts per user, two users, cross-user protocol denial, and
no adapter invocation after rejected operations. `AccountOperationErrorCode.AccountNotOwned` rejects unknown or
cross-user account access before decryption or network activity. Additional mail
operations should use the same boundary rather than calling repositories directly
from UI handlers.

## Credential cipher

`encryptCredential()` and `decryptCredential()` use Bun Web Crypto AES-256-GCM,
a 32-byte base64 key supplied by the operator, a random IV per credential, and the
local account ID as additional authenticated data. Envelopes contain only version,
algorithm, IV, and ciphertext. Numeric `CredentialCipherErrorCode` failures contain
no plaintext or ciphertext. Key generation, storage, and repository integration are
separate concerns.

## Account schemas

The SQLite table is defined in `src/server/persistence/schema.ts`; the MySQL/TiDB
variant with explicit column widths is in `schema.mysql.ts`. Generate reviewed
migrations from the package directory:

```bash
bun run db:generate:sqlite
bun run db:generate:mysql
```

Apply migrations only as deliberate operator actions:

```bash
LAN_MAIL_DATABASE_URL="sqlite:./lan-mail.db" bun run db:migrate

LAN_MAIL_DATABASE_URL="<mysql-url-from-your-secret-store>?tls=true" \
bun run db:migrate
```

The same URL parser selects the migration and application persistence factories.
MySQL TLS is optional for trusted isolated networks, but when enabled it always
verifies the server certificate. The command never enables public-key retrieval and
never prints the connection URL. Application startup does not run migrations
automatically.

Migrations live in `drizzle/sqlite` and `drizzle/mysql` and are never applied
implicitly on application startup. The schemas contain account metadata only, not
passwords or credentials. The MySQL adapter and live migration/repository test have
passed against a disposable local MySQL instance; TiDB itself remains untested.

`MysqlMailAccountRepository` implements the same account repository interface as the
SQLite adapter, sharing validation and numeric errors. The opt-in integration test
uses `MYSQL_TEST_URL`; public-key retrieval is enabled only in its disposable
loopback test pool and must not become the production connection policy.

The `mail_account_connections` table stores IMAP/SMTP host, port, TLS mode,
username, timestamps, and a non-null encrypted credential envelope. It references
the account ID with cascade deletion. There is no plaintext password column, and
connection data is never added to the browser-safe `MailAccount` type.

`SqliteMailAccountConnectionRepository` implements transactional ownership-checked
creation and SQL-joined ownership reads for connection settings. It accepts only
`EncryptedCredential` values and uses numeric `AccountConnectionErrorCode` failures
without exposing credential or database-response contents. The matching
`MysqlMailAccountConnectionRepository` uses the same interface and has passed the
live MySQL create/read/non-owner test alongside the account repository.

The `users` table maps an OIDC issuer + subject to a local user with a unique
constraint; email and display name remain optional metadata. The `sessions` table
stores only a unique token hash and expiry, references the user with cascade
deletion, and never stores a raw session bearer token.

`SqliteUserRepository` implements identity upsert and local-ID lookup. Repeated OIDC
logins update profile fields without duplicate users, while the same subject from a
different issuer creates a distinct local user. Returned `LocalUser` objects exclude
issuer/subject internals. `MysqlUserRepository` provides the same behavior through a
MySQL upsert followed by an issuer/subject lookup; its stable-ID, profile-update,
local-ID lookup, and issuer-isolation behavior passed the live MySQL test.

`SqliteSessionRepository` implements creation, active lookup by hash and expiry,
and deletion by hash. Results exclude the token hash, and failures use numeric
`SessionRepositoryErrorCode` values. `MysqlSessionRepository` implements the same
interface and passed live creation, active lookup, expiry-boundary, deletion, and
user-association checks against MySQL.

`SessionService` generates opaque 32-byte base64url tokens, returns each raw token
once for future cookie use, and stores only its SHA-256 hash. Sessions default to
seven days, support active lookup and deletion, and reject malformed tokens before
hashing or database access. No HTTP cookie or Casdoor-session integration is
implemented yet.

`SqliteMailAccountRepository` implements the server-side `MailAccountRepository`
interface for creating metadata, listing one user's accounts, and reading by account
ID only when that user owns it. Both dialects also implement `deleteOwned()` as an
atomic account-ID + user-ID delete. Unknown and non-owned accounts are no-ops;
successful owner deletion cascades to the connection row. Repository failures use
native Promise rejection with sanitized `MailAccountRepositoryError` values.

## Real-server smoke test

Point the proof script at a disposable IMAP/SMTP account by copying the root
`.env.proof.example` to `.env.proof.local` and setting `MAIL_*`, `IMAP_*`, and `SMTP_*`
there. This separate ignored file keeps live-proof credentials out of normal
application configuration. Standard application use and automated tests need none of
these variables. The proof runs both verifications in parallel, prints only `OK` or a
safe error code, and exits nonzero on failure. Ports default to 993/465. Set
`IMAP_SECURE=false` or `SMTP_SECURE=false` only for explicit plaintext on a trusted
isolated network (commonly ports 143/25); no STARTTLS upgrade is attempted.

```bash
# From the repository root after editing .env.proof.local:
bun --env-file=.env.proof.local --filter @lan-mail/email-core proof:mail-auth
```

Nothing is persisted, and credentials or provider responses are never printed. Real
IMAP and SMTP authentication have passed against a trusted-TLS test account. The live
proof exposed an invalid implicit-TLS + mandatory-STARTTLS combination. The transport
now deliberately supports only implicit TLS or explicit plaintext without an upgrade;
`rejectUnauthorized` remains true for TLS connections.

After authentication, run the non-mutating folder/page/read proof from the repository
root:

```bash
bun --env-file=.env.proof.local --filter @lan-mail/email-core proof:mail-operations
```

It prints only operation status and counts, never message metadata values or content.
Folder listing, a five-message page, and bounded reading of the newest message have
passed against the real test account. No SMTP action is included.

The separate send proof requires an explicit `MAIL_TEST_RECIPIENT` and optionally
`MAIL_TEST_SENDER` (defaulting to `MAIL_USERNAME`):

```bash
bun --env-file=.env.proof.local --filter @lan-mail/email-core proof:mail-send
```

It sends a static plain-text interoperability message and prints only `SMTP send: OK`
or a sanitized failure. The real send has passed; no recipient, credentials, content,
or provider response were printed.

## Verify

```bash
bun --filter @lan-mail/email-core test
bun --filter @lan-mail/email-core typecheck
```

Add focused Bun tests alongside each implemented behavior. The IMAP and SMTP test
suites check authentication options, cleanup, and credential-safe failures without
opening real network connections. Authentication uses native Promise flow with
sanitized `AuthenticationError` rejections; no custom result wrapper is needed.

`listImapFolders()` uses the same policy and ImapFlow's `verifyOnly` mode with
`includeMailboxes`, returning only browser-safe `MailFolder` metadata after the
server connection logs out.

`sendPlainTextEmail()` sends plain text only through Nodemailer, with recipient and
header validation, file/URL access disabled, and transport cleanup. Sending uses
numeric `MailSendErrorCode` failures without exposing message contents.

`listImapMessages()` opens a folder read-only and fetches a bounded page of envelope
metadata, newest first. It defaults to 50 entries, caps pages at 100, skips empty
fetches, and always logs out/closes. Message bodies and raw headers are excluded.

`readImapMessage()` opens a folder read-only and fetches one UID with a 1 MB source
limit. It returns plain text plus an optional HTML alternative. Multipart alternatives
are preserved, and Mailparser generates a plain-text fallback for HTML-only messages.
Attachments and raw MIME source are not returned. HTML remains untrusted data and must
be allowlist-sanitized before rendering; remote images require an explicit user action.
Missing messages return `null`, and oversized sources use
`MailReadErrorCode.MessageTooLarge`.
