# One image: the API, which also serves the web app and the admin panel.
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc ./
COPY packages/core/package.json packages/core/
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY apps/admin/package.json apps/admin/

FROM base AS web
RUN pnpm install --frozen-lockfile
COPY . .
ENV EXPO_NO_TELEMETRY=1 EXPO_PUBLIC_API_URL=
RUN pnpm build

FROM base
RUN pnpm install --frozen-lockfile --prod --filter "@besa7a/api..."
COPY tsconfig.base.json ./
COPY packages/core packages/core
COPY apps/api apps/api
COPY --from=web /app/apps/mobile/dist web
COPY --from=web /app/apps/admin/dist web/admin
ENV NODE_ENV=production WEB_DIR=/app/web PORT=4000
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s CMD wget -qO- http://127.0.0.1:4000/healthz || exit 1
WORKDIR /app/apps/api
CMD ["node", "--import", "tsx", "src/main.ts"]
