# Prompt 2: Build the backend + admin CMS (run after Prompt 1)

Paste everything below the line into a Claude Code session in the repo root. Prerequisites:
`docs/cms/frontend-review.md` (from Prompt 1) and `docs/cms/2-backend-plan.md` exist.

---

You are building the backend and admin panel for the Volta storefront. Read, in this order:
`docs/cms/frontend-review.md`, `docs/cms/2-backend-plan.md`, then the storefront source it references.
The plan is the spec. If the review contradicts the plan, follow the review, and record the change in
`docs/cms/decisions.md`.

## Goal
A fully working, end-to-end system: Postgres (Neon) → Fastify API (Cloud Run) → admin SPA, with the storefront
reading all content from the API. An owner must be able to manage products, collections, categories, media, reviews,
menus, redirects, site settings, and **edit the layout and copy of the homepage and any other page** (add, remove,
reorder, hide blocks; create new pages) without touching code.

## Non-negotiables
- **Clean, organised, easy to read.** Flat feature modules (`routes.ts`, `service.ts`, `schema.ts`). Small files,
  descriptive names, no clever abstractions, comments only for the "why". No dead code, no copy-paste duplicates.
- Zod schemas in `packages/shared` are the single source of truth for API input and block props.
- Money in integer paise. Slugs are the public IDs. Published-only on public endpoints.
- Admin UI uses the storefront's design tokens, fonts and icon style so the two feel like one product.
- Storefront visuals and animations must not regress: section components keep their markup; only their data source changes.
- No secrets in the repo. Config via env; `.env.example` documents every variable.

## How to work
1. Execute the plan's phases in order (0 → 6). Phase 7 (checkout) is out of scope unless told otherwise.
2. After each phase: run typecheck, tests and a build; run the app and exercise the new feature (browser for UI,
   curl for API); fix what is broken; then commit with a message describing the phase. Do not start the next phase
   with failures outstanding.
3. Write tests as you go: unit tests for services and block schemas, API tests for every route group (auth required,
   validation errors, happy path), and Playwright flows for login, create product, publish a homepage edit.
4. Seed script: import today's catalogue and homepage from `src/products.js` and `src/data/home/*` into the DB,
   fixing the defects listed in the review (dead links, missing earrings, inconsistent categories, idol prices).
   Flag any product data you had to invent; use clearly marked placeholders, never fake reviews presented as real.
5. Keep `docs/cms/decisions.md` (what you chose and why) and a root `README` with: local setup in under 5 commands,
   env variables, how to add a new block type (a short worked example), how to migrate the DB, how to deploy.

## Local development
Use a Neon dev branch via `DATABASE_URL` (ask me for it only when you reach the point of needing it; until then use a
local Postgres or `docker compose` so work is not blocked). Provide `npm run dev` at the root that starts API, admin and storefront.

## Deployment deliverables (written and dry-run tested, not executed against my GCP until I give credentials)
`infra/Dockerfile`, `cloudbuild.yaml`, a `deploy.md` runbook with exact `gcloud` commands (Artifact Registry,
Secret Manager, Cloud Run, bucket + CORS + IAM, domain mapping), and a migration step in CI. Run the container
locally to prove it boots and `/healthz` responds.

## Definition of done
- All plan phases 0–6 complete, tests green, `npm run build` clean for all three apps.
- Fresh clone → seeded local system in ≤5 commands; storefront renders entirely from API data.
- Owner walkthrough script (`docs/cms/owner-walkthrough.md`): create a product, put it in a collection, add a new
  block to the homepage, reorder sections, preview, publish, roll back.
- A final report listing what was verified, what was not, and what I must provide (GCP project id, region, Neon
  connection strings, domain, bucket name, first owner email).

Stop and ask only if blocked by something that needs my credentials or a business decision you cannot default.
