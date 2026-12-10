FROM bun:1.4.5-alpine AS build
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --registry https://registry.npmmirror.com && bun run build

FROM bun:1.4.5-alpine AS start
WORKDIR /app
ENV NODE_ENV=production
COPY . .
RUN bun install --frozen-lockfile --registry https://registry.npmmirror.com --production && bun pm cache rm
COPY --from=build /app/apps/web/dist ./apps/web/dist
CMD ["bun", "run", "start"]
