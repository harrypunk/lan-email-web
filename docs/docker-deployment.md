# Docker deployment

The production image runs the TanStack Start web application with Bun on Alpine Linux.
It contains the compiled web client/server, production dependencies, and the deliberate
SQLite/MySQL migration runner. Development tools, Storybook, and tests are excluded from
the runtime image; local dotenv files and local databases are excluded from the build
context.

## Requirements

- Docker with BuildKit.
- A reachable Casdoor or compatible OIDC issuer.
- An OIDC client whose callback exactly matches the public LAN Mail callback URL.
- HTTPS for the public web URL. LAN Mail session cookies always use `Secure`; do not
  deploy direct HTTP except for local development on `localhost`.
- A persistent SQLite volume or a reachable MySQL-compatible database.
- A stable Base64-encoded 32-byte credential-encryption key. Back it up separately from
  the database; losing it makes stored mail passwords unreadable.

## Configure

Create an ignored `.env.docker.local` beside the repository root:

```dotenv
OIDC_ISSUER=https://auth.example.lan
OIDC_CLIENT_ID=lan-mail
OIDC_CLIENT_SECRET=replace-with-the-client-secret
OIDC_REDIRECT_URI=https://mail.example.lan/auth/oidc/callback

LAN_MAIL_DATABASE_URL=sqlite:/data/lan-mail.db
LAN_MAIL_CREDENTIAL_KEY=replace-with-a-base64-encoded-32-byte-key
```

Docker's `--env-file` syntax is not Bun's dotenv parsing: leave values unquoted as
shown, because surrounding quotes can otherwise become part of the value. For a public
OIDC client, omit `OIDC_CLIENT_SECRET`. Generate a new key locally with,
for example, `openssl rand -base64 32`. Never reuse an example key, commit the dotenv
file, or print the key in CI logs. Register the exact `OIDC_REDIRECT_URI` with Casdoor.

The container listens on port `3000`. It defaults to SQLite at `/data/lan-mail.db`;
the explicit setting above is recommended for clarity.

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
docker build --build-arg VERSION=1.0.0 \
  --tag lan-mail:1.0.0 --tag lan-mail:latest .
```

## Apply migrations deliberately

Migrations are not run automatically at application startup. Back up an existing
database before upgrading its schema. For a new SQLite deployment, create a named
volume and run the migration command once:

```bash
docker volume create lan-mail-data

docker run --rm \
  --env-file .env.docker.local \
  --volume lan-mail-data:/data \
  lan-mail:1.0.0 \
  bun --filter @lan-mail/email-core db:migrate
```

The same one-off command applies MySQL migrations when `LAN_MAIL_DATABASE_URL` uses a
`mysql://` URL. It prints only the selected database driver, not its URL or credentials.

## Run

```bash
docker run --detach \
  --name lan-mail \
  --restart unless-stopped \
  --publish 3000:3000 \
  --env-file .env.docker.local \
  --volume lan-mail-data:/data \
  lan-mail:1.0.0
```

Place the container behind the HTTPS reverse proxy that serves the configured public
callback origin. Do not expose IMAP/SMTP administration interfaces through this app.

Useful checks:

```bash
docker ps --filter name=lan-mail
docker logs lan-mail
docker inspect --format '{{json .State.Health}}' lan-mail
```

The image runs as the non-root `bun` user. A named volume initialized from the image
inherits suitable `/data` ownership. For a host bind mount, ensure that the container's
`bun` user can write the mounted directory before running migrations or the app.

## MySQL-compatible persistence

Set `LAN_MAIL_DATABASE_URL` instead of mounting SQLite data, for example:

```dotenv
LAN_MAIL_DATABASE_URL=mysql://lan_mail:replace-me@database.example.lan:3306/lan_mail?tls=true
```

URL-encode special characters in the username/password. Keep TLS certificate
verification enabled. Run the same migration command before starting the application.
MySQL-compatible behavior has a live proof; actual TiDB parity remains a separate
validation item in `PLAN.md`.

## Backup and upgrade

For SQLite, stop the application before copying the database so the backup is
consistent. Back up `/data` and the credential-encryption key together, securely. Do
not place backups in the Docker build context or Git.

For each upgrade:

1. Stop the old `lan-mail` container and back up persistent data plus the key.
2. Build the new immutable image with an explicit `VERSION`.
3. Run `db:migrate` in a one-off container using the new image and the same environment
   and database/volume.
4. Remove the old application container and start the new image.
5. Verify health, login, account ownership, and mailbox operations without logging
   credentials or message bodies.

Keep the previous image and a verified backup available for recovery. Schema rollback
is not automatic; restore the matching backup when rolling back application code.
