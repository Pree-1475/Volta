# Volta — Storefront & CMS

Monorepo for Volta's 18K gold-plated jewellery & pure silver god idols storefront, API, and admin panel.

## Quick Start (Local Development)

```bash
npm install
npm run dev:db -w @volta/api          # Terminal 1: local PGlite Postgres on :54329
npm run db:migrate && npm run db:seed # Terminal 2: apply migrations & seed 19 products + pages
npm run dev:api                       # Terminal 2: Fastify API on :8080
npm run dev -w @volta/storefront      # Terminal 3: Storefront on :5173
npm run dev -w @volta/admin           # Terminal 4: Admin on :5174 (/admin/)
```

## Workspaces
- `packages/shared`: Zod schemas, block registry, `FieldSpec` definitions, currency helpers.
- `apps/api`: Fastify 5 + Drizzle ORM + sharp media pipeline + static/SEO serving.
- `apps/storefront`: React 18 + Vite storefront reading from `/api/public/*`.
- `apps/admin`: React 18 + Vite + TypeScript editorial admin panel at `/admin/`.
