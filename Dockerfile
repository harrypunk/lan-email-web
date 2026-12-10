FROM bun:1.4.5-alpine AS build
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --registry https://registry.npmmirror.com && bun run build

FROM bun:1.4.5-alpine AS start
WORKDIR /app
ENV NODE_ENV=production
COPY docker/runtime/package.json docker/runtime/bun.lock ./
RUN bun install --frozen-lockfile --registry https://registry.npmmirror.com --production && bun pm cache rm
COPY --from=build /app/apps/web/dist ./apps/web/dist
COPY packages/email-core ./packages/email-core
CMD ["bun", "/app/node_modules/srvx/bin/srvx.mjs", "--prod", "--static", "/app/apps/web/dist/client", "/app/apps/web/dist/server/index.js"]
