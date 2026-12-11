# One image serves the API, the storefront and the admin panel (see docs/cms/decisions.md).
FROM node:22-slim AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/admin/package.json apps/admin/
COPY apps/storefront/package.json apps/storefront/
RUN npm ci
COPY . .
RUN npm run build
RUN npm prune --omit=dev

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production PORT=8080 \
    STOREFRONT_DIR=/app/apps/storefront/dist \
    ADMIN_DIR=/app/apps/admin/dist
COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/drizzle ./apps/api/drizzle
COPY --from=builder /app/apps/api/seed-assets ./apps/api/seed-assets
COPY --from=builder /app/apps/storefront/dist ./apps/storefront/dist
COPY --from=builder /app/apps/admin/dist ./apps/admin/dist
USER node
EXPOSE 8080
CMD ["node", "apps/api/dist/server.js"]
