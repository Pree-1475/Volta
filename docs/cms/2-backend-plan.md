# Volta backend + admin: build plan

Status: plan, based on a read of the current frontend (see "What the frontend tells us").
Targets: GCP Cloud Run, Postgres on Neon. Goal: an admin panel that controls products, collections and
every page's layout and copy, with no code change needed for routine edits.

## 1. What the frontend tells us

The storefront is a static Vite/React SPA. All content is in source files:

| Content | Where it lives now | Becomes |
|---|---|---|
| Catalogue (12 jewellery + 7 idols with size options) | `src/products.js` | `products`, `product_variants` |
| Showcase / collections page data | `src/data/collections.js`, `src/data/home/collection-showcase.js` | `collections`, filters |
| Homepage sections (hero, categories, best sellers, trust bar, idols, showcase) | `src/data/home/*.js` | page **blocks** |
| Announcement bar | `src/data/home/announcements.js` | block / site setting |
| Testimonials | `src/testimonials.js` (sample copy) | `reviews` |
| Link targets | `src/constants/routes.js` | `menus`, `redirects`, `pages` |
| Images | `images.js` (Unsplash), `public/photos/*` | `media` in Cloud Storage |

Known defects the migration must resolve (details go in `frontend-review.md`): showcase links point to product ids that
do not exist; no earrings in the catalogue though advertised; category keys differ between files; idol prices conflict;
cart, wishlist, search, about, blogs routes are linked but not built.

## 2. Architecture

```
Browser ──► Storefront (static SPA, Cloud Storage + CDN or Cloud Run)
        └─► Admin SPA  (/admin, same design system)
                 │  JSON over HTTPS
                 ▼
          API (Cloud Run, Node 20 + TypeScript)
            ├─ Postgres (Neon, pooled connection)
            ├─ Cloud Storage bucket (media, signed upload URLs)
            └─ Secret Manager (DATABASE_URL, session secret)
```

- **One API service, one codebase**, split into feature modules. Public read endpoints and admin endpoints are
  separate route groups; admin is behind auth.
- **Storefront stays a SPA.** It fetches published content from `/api/public/*` via a small data layer that replaces
  the hardcoded imports. Because an SPA hurts SEO, add a Cloud Run prerender/SSR step for product and collection pages
  in phase 6 (meta tags + JSON-LD are the priority).

### Stack choices (picked for clarity, not novelty)
- **Fastify + TypeScript**: small, fast, schema-first.
- **Zod** validates every request and every block's props; types are inferred from the same schemas.
- **Drizzle ORM + drizzle-kit** migrations; `@neondatabase/serverless` or `pg` against Neon's **pooled** host.
- **Admin UI**: React + Vite + react-router, reusing `tokens.css`, `ui.css`, fonts and icons from the storefront.
  TanStack Query for data; React Hook Form + Zod for forms; dnd-kit for drag-ordering.
- **Auth**: email + password (argon2id), HTTP-only `SameSite=Lax` session cookie, sessions in Postgres,
  roles `owner | editor`. No third-party auth dependency.
- **Media**: browser uploads straight to Cloud Storage with a signed URL; API stores metadata only. `sharp` creates
  responsive sizes (webp/avif) on upload.
- **Tests**: Vitest for unit, Supertest against a Neon branch for API tests, Playwright for a few admin flows.

## 3. Repo layout (monorepo, clean and flat)

```
volta/
├─ apps/
│  ├─ storefront/          # existing Vite app, moved here
│  ├─ admin/               # admin SPA
│  └─ api/                 # Fastify service
│     └─ src/
│        ├─ modules/       # one folder per feature
│        │  ├─ auth/ users/ products/ collections/ categories/
│        │  ├─ pages/ blocks/ menus/ media/ reviews/ settings/
│        │  └─ each: routes.ts  service.ts  schema.ts  (db table in db/schema/)
│        ├─ db/            # drizzle schema, migrations, seed
│        ├─ plugins/       # auth, error handler, rate limit, logging
│        └─ server.ts
├─ packages/
│  └─ shared/              # Zod schemas + types for blocks and entities (used by all three apps)
├─ infra/                  # Dockerfile(s), cloudbuild.yaml, deploy scripts
└─ docs/cms/
```

Rule: a module owns its routes, service logic and schema. Routes stay thin; logic lives in `service.ts`; no module
imports another module's routes.

## 4. Data model (Postgres)

Money is stored as **integer paise** (₹799 = 79900) and formatted in the UI. All tables have `id uuid`, `created_at`,
`updated_at`. Slugs are unique and are the public identifiers.

**Catalogue**
- `categories` (slug, name, description, image_id, parent_id, sort_order, status)
- `products` (slug, name, category_id, description rich text, material, purity, status `draft|active|archived`,
  badge, rating cache, seo_title, seo_description, sort_order)
- `product_variants` (product_id, label e.g. `4 inch`, sku, price_paise, compare_at_paise, weight_g, height_in,
  stock_qty, track_stock, is_default). Plain jewellery has one variant; idols have 2"/4"/6".
- `product_media` (product_id, media_id, alt, sort_order)
- `product_attributes` (product_id, key, value) for material, colour, style filters; `filter_definitions` define
  which attributes show in the collections sidebar.
- `collections` (slug, title, description, hero_media_id, type `manual|smart`, rule jsonb, status, sort_order) and
  `collection_products` (collection_id, product_id, sort_order). Smart rules (e.g. category = rings AND tag = new)
  evaluated by a query builder.

**Content**
- `pages` (slug, title, template `home|collection|content`, status, seo jsonb, published_version_id)
- `page_versions` (page_id, number, blocks jsonb, created_by, note, state `draft|published|archived`)
  Blocks live as an ordered array of `{ id, type, props, visible }` validated by the per-type Zod schema in
  `packages/shared`. Draft/publish/restore operates on versions, so nothing live is edited in place.
- `globals` (key, data jsonb, draft jsonb): header, footer, announcement bar, trust items, mobile dock. Same
  draft/publish behaviour, key-addressed.
- `menus` + `menu_items` (menu, label, target_type `url|page|collection|product`, target_id, sort_order, parent_id)
- `redirects` (from_path, to_path, status_code)
- `reviews` (product_id, author, city, rating, body, status `pending|approved|rejected`, source)
  Only approved reviews render. The current sample testimonials must not ship as real customer reviews.
- `site_settings` (single row jsonb: brand, contact, social, shipping and return copy, currency, serviceable pincodes)

**System**
- `media` (storage_key, mime, width, height, bytes, alt_default, focal_x, focal_y, uploaded_by)
- `users` (email, password_hash, name, role, active) and `sessions`
- `audit_log` (user_id, action, entity, entity_id, diff jsonb, at)

## 5. The customisable page system

Every storefront section becomes a **block type** with a typed schema and an admin form. Initial registry, one per
existing component:

| Block type | Replaces | Key props |
|---|---|---|
| `hero_panels` | `home/hero/Hero` | panels[{title, index, link, media: images[]|video, focal}] |
| `category_grid` | `shop-by-category` | items[{category ref or custom, label, image}] |
| `product_carousel` | `best-sellers`, `featured-products` | heading, source (manual list / collection ref / category), limit |
| `trust_bar` | `trust-bar` | items[{icon enum, title, text}] |
| `idols_feature` | `silver-idols` | featured product ref, kicker, spec line, arch items[product refs] |
| `collection_showcase` | `collection-showcase` | tabs[{label, heading, filter source, link}] |
| `rich_text`, `image_banner`, `image_text_split`, `faq`, `testimonials`, `newsletter`, `video`, `spacer` | new, so any page can be built | |
| `jewellery_box` | `jewellery-box` | heading, copy, cta |

Admin capabilities: add / remove / reorder / hide blocks, edit props with live preview, change per-block theme
options (background, spacing, alignment), create new pages from a template, per-page SEO. Section components keep
their current markup and animation; they receive props from the API instead of importing data files. The animation
constraints (ScrollChain, pinned sections) are catalogued in the review, so a block may declare
`requires_scroll_refresh`.

Escape hatch: block schemas are versioned (`type`, `schema_version`) and a migration function upgrades stored props.

## 6. API surface

Public (cached, no auth): `GET /api/public/pages/:slug`, `/globals`, `/menus/:key`, `/products`
(filter, sort, paginate), `/products/:slug`, `/collections`, `/collections/:slug`, `/search?q=`, `/reviews?product=`,
`POST /api/public/pincode-check`. Responses are published-only and send `Cache-Control` + ETag.

Admin (session + role): CRUD for every entity above under `/api/admin/*`, plus
`POST /pages/:id/versions`, `/publish`, `/restore/:n`, `GET /pages/:id/preview-token`,
`POST /media/sign-upload`, `POST /media/:id/finalize`, `POST /products/bulk`, CSV import/export, `GET /audit`.

Conventions: Zod on every input, one error shape `{ error: { code, message, fields? } }`, cursor pagination,
request-id logging, rate limit on auth and public search.

## 7. Admin panel (matches the storefront look)

Uses Volta's tokens: ivory/gold palette, Cormorant Garamond headings, Inter UI text, soft grain, the same buttons,
inputs, cards and icons. Calm, spacious, no generic dashboard look.

Screens: Login · Dashboard (drafts, low stock, pending reviews, recent edits) · Products (table, filters, bulk
actions, editor with variants, gallery drag-order, SEO) · Categories · Collections (manual + smart) · **Pages**
(page list, block editor with side-by-side live preview, version history, publish/schedule) · Globals (header,
footer, announcement bar, trust bar) · Menus · Media library (grid, search, alt text, focal-point picker) ·
Reviews moderation · Redirects · Site settings · Users & roles · Audit log.

Quality bar: autosave drafts, unsaved-changes guard, keyboard-accessible drag reorder, optimistic updates with
rollback, empty/loading/error states on every screen, mobile-usable.

Preview: the storefront accepts `?preview=<token>` and renders the draft version; the admin embeds it in an iframe
and updates it with `postMessage` as fields change.

## 8. Deployment: Cloud Run + Neon

- **Neon**: project with branches `main` (prod) and `dev`; use the **pooled** connection string for the API (Cloud Run
  scales out, so unpooled connections would exhaust Neon's limit). Migrations run with the direct string. Enable
  point-in-time restore; use a branch per PR for API tests.
- **Cloud Run**: one container for the API (`min-instances=1` in prod to avoid cold-start login lag, `0` in dev),
  concurrency 80, CPU only during requests. Health endpoint `/healthz`. Region: `asia-south1` (Mumbai) to match
  Indian customers and keep Neon in a nearby AWS region (`ap-south-1` where available).
- **Static hosting**: storefront and admin builds to a Cloud Storage bucket behind Cloud CDN / HTTPS load balancer,
  or as a second Cloud Run service (nginx). Either way one domain: `/api` → Cloud Run, `/admin` → admin, rest → storefront.
- **Secrets**: `DATABASE_URL`, `SESSION_SECRET` in Secret Manager, mounted as env vars. Never in the repo or image.
- **Media**: public-read bucket for derived images (long cache), private bucket path for originals; a dedicated
  service account with only `storage.objectAdmin` on the media bucket; CORS limited to our domains.
- **CI/CD**: Cloud Build trigger on `main`: install → typecheck → test → build image → run migrations → deploy to Cloud
  Run with traffic rollback available. PRs run tests against a Neon branch.
- **Observability**: structured JSON logs to Cloud Logging, error reporting, uptime check on `/healthz`.
- **Security**: HTTPS only, secure cookies, CSRF token on mutating admin calls, Helmet headers, argon2id, login rate
  limiting and lockout, input validation everywhere, upload type/size allow-list, audit log of every admin write.

## 9. Phases (each ends with something usable)

| # | Deliverable | Done when |
|---|---|---|
| 0 | Monorepo set up, tooling, CI, Dockerfile, Neon + Cloud Run hello-world deployed | `/healthz` live on GCP |
| 1 | Auth, users, audit, media upload to Cloud Storage | owner can log in and upload an image |
| 2 | Catalogue: categories, products, variants, collections + **seed script importing today's `products.js`** | admin edits a product and `/api/public/products` reflects it |
| 3 | Storefront switched to the API for catalogue, product page and collections page | no import from `src/products.js` remains |
| 4 | Pages + blocks + globals + menus, with draft/publish/versions; homepage rebuilt from blocks | owner reorders homepage sections and publishes without a deploy |
| 5 | Admin polish: preview, reviews moderation, redirects, settings, bulk and CSV | full admin checklist passes |
| 6 | SEO prerender, caching, performance pass, security review, backups drill | Lighthouse and security checklist green |
| 7 (optional) | Cart, checkout, orders, payments (Razorpay), inventory decrement | depends on the owner's answer to "sell online?" |

Phase 2 includes cleaning the catalogue defects (slug unification, earrings, idol price reconciliation) in the seed.

## 10. Decisions assumed (change if wrong)

1. Selling online (cart, orders, Razorpay) is a **later phase**; the CMS ships first with enquiry/WhatsApp as the
   fallback CTA. The schema leaves room for orders.
2. Currency INR only; GST-inclusive display prices.
3. One language (English). Block props are not localised yet.
4. Two roles are enough (`owner`, `editor`).
5. TypeScript for the new apps; the existing storefront stays JS and adopts the shared types gradually.
6. Single production environment plus a dev environment; no per-editor staging sites.
