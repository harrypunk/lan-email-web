FROM bun:1.4.5-alpine AS build
WORKDIR /app

COPY .gitignore ./.gitignore
COPY package.json bun.lock tsconfig.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY apps/tui/package.json ./apps/tui/package.json
COPY packages/email-core/package.json ./packages/email-core/package.json
RUN bun install --frozen-lockfile

COPY apps/web ./apps/web
COPY packages/email-core ./packages/email-core
RUN cd apps/web && bun run build

FROM bun:1.4.5-alpine AS runtime
ARG VERSION=1.0.0
LABEL org.opencontainers.image.title="LAN Mail" \
	org.opencontainers.image.version="${VERSION}"

WORKDIR /app
ENV NODE_ENV=production \
	HOST=0.0.0.0 \
	PORT=3000 \
	LAN_MAIL_DATABASE_URL=sqlite:/data/lan-mail.db

COPY package.json bun.lock tsconfig.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY apps/tui/package.json ./apps/tui/package.json
COPY packages/email-core/package.json ./packages/email-core/package.json
RUN bun install --frozen-lockfile --production && bun pm cache rm

COPY --from=build /app/apps/web/dist ./apps/web/dist
COPY packages/email-core/src ./packages/email-core/src
COPY packages/email-core/scripts/migrate.ts ./packages/email-core/scripts/migrate.ts
COPY packages/email-core/drizzle ./packages/email-core/drizzle

RUN mkdir -p /data && chown bun:bun /data
USER bun
VOLUME ["/data"]
EXPOSE 3000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
	CMD bun -e "fetch('http://127.0.0.1:3000/').then((response) => { if (!response.ok) process.exit(1); }).catch(() => process.exit(1));"

CMD ["bun", "--filter", "@lan-mail/web", "start"]
