# Docker deployment

The production image builds and starts the web application with Bun on Alpine Linux.
It contains the compiled app, production dependencies, and the deliberate database
migration runner. It does not choose a database vendor, storage service, or deployment
provider. Persistence is selected entirely by the application's `LAN_MAIL_DATABASE_URL`
configuration and its available persistence adapters. The minimal runtime dependencies
are pinned in `docker/runtime`; update them when server runtime externals or migration
requirements change.

The Dockerfile intentionally handles only build and startup. Configure health probes,
security context, storage, resource limits, network policy, and other runtime capabilities
in Kubernetes or your chosen orchestrator.

## Requirements

- Docker.
- A reachable Casdoor or compatible OIDC issuer.
- An OIDC client whose callback exactly matches the public LAN Mail callback URL.
- HTTPS for the public web URL. Session cookies always use `Secure`; do not deploy direct
  HTTP except for local development on `localhost`.
- Database configuration supported by the application, with any required persistence
  managed by your environment. See `.env.example` for the URL setting.
- A stable Base64-encoded 32-byte credential-encryption key. Back it up independently and
  securely; losing it makes stored mail passwords unreadable.

## Configure

Create an ignored `.env.docker.local` beside the repository root:

```dotenv
OIDC_ISSUER=https://identity.example.lan
OIDC_CLIENT_ID=lan-mail
OIDC_CLIENT_SECRET=replace-with-the-client-secret
OIDC_REDIRECT_URI=https://mail.example.lan/auth/oidc/callback

LAN_MAIL_DATABASE_URL=replace-with-your-database-url
LAN_MAIL_CREDENTIAL_KEY=replace-with-a-base64-encoded-32-byte-key
```

For a public OIDC client, omit `OIDC_CLIENT_SECRET`. Generate a new key locally with,
for example, `openssl rand -base64 32`. Never commit the dotenv file or print secrets in
CI logs. Register the exact `OIDC_REDIRECT_URI` with your identity provider.

Docker's `--env-file` syntax is not Bun's dotenv parsing: leave values unquoted as shown,
because surrounding quotes can otherwise become part of the value. Follow the URL and
TLS rules of the configured persistence adapter; do not place credentials in command
arguments or image labels.

## Build

From the repository root:

```bash
make image
```

This builds `lan-mail:1.0.0` and `lan-mail:latest`. Override either value when needed:

```bash
make image IMAGE=registry.example.lan/lan-mail VERSION=1.0.0
```

The equivalent Docker command is:

```bash
docker build --tag lan-mail:1.0.0 --tag lan-mail:latest .
```

## Apply migrations deliberately

Migrations are not run automatically at application startup. Back up existing persistent
data before upgrading its schema, then run:

```bash
docker run --rm \
  --env-file .env.docker.local \
  --workdir /app/packages/email-core \
  lan-mail:1.0.0 \
  bun scripts/migrate.ts
```

Use the same database configuration for migration and application containers. The
migration command prints only the selected driver category, not its URL or credentials.

## Run

```bash
docker run --detach \
  --name lan-mail \
  --restart unless-stopped \
  --publish 3000:3000 \
  --env-file .env.docker.local \
  lan-mail:1.0.0
```

The container listens on port `3000`. Place it behind the HTTPS reverse proxy serving
the configured public callback origin. Mount persistent storage only when required by
your selected persistence configuration.

Useful checks:

```bash
docker ps --filter name=lan-mail
docker logs lan-mail
docker inspect --format '{{.State.Status}}' lan-mail
```

For Kubernetes, use an HTTP GET probe for `/` on port `3000`, inject OIDC/database/key
settings through Secrets and environment configuration, and apply your normal security
context, resource limits, storage, network policies, and replica lifecycle settings.

## Backup and upgrade

Back up persistent data and the credential-encryption key together according to your
chosen database/storage system. Keep the previous image and a verified backup available
for recovery.

For each upgrade:

1. Stop writes to the old deployment and back up persistent data plus the key.
2. Build the new immutable image with an explicit `VERSION`.
3. Run `db:migrate` in a one-off container using the new image and the same environment.
4. Roll out the new application image.
5. Verify login, account ownership, and mailbox operations without logging credentials
   or message bodies.

Schema rollback is not automatic; restore the matching backup when rolling back
application code.
