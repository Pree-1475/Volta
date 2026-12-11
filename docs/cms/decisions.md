# Volta CMS — Architectural Decisions

1. **Single Cloud Run service serves static apps** (`apps/api` serves `/`, `/admin/`, `/api/*`) instead of GCS+CDN for simpler initial deploy.
2. **Media upload goes through the API** (multipart, 15 MB cap) so `sharp` can generate WebP variants before saving to local disk or GCS.
3. **scrypt (Node built-in)** instead of argon2id to avoid native module compilation in containers.
4. **No `menus` table**: header and footer links live in `globals` (`header`, `footer`).
5. **`globals` table stores `settings`** alongside `header`, `announcement`, `trust`, `footer`.
6. **Pages**: working copy in `pages.draft_blocks`; publish snapshots into immutable `page_versions`; restore copies a snapshot back into `draft_blocks`.
7. **Product filter attributes** are a JSONB column (`products.attributes`) governed by `filter_definitions`.
8. **Prices are integer paise in DB**; admin forms and public API use rupees (`toPaise`/`toRupees`).
9. **Admin list endpoints** use `limit/offset` + `total`.
10. **Smart collections** evaluate rules in `getActiveProductsForCollection`.
11. **Storefront styling**: the home/shop sections use `tokens.css` and plain CSS; the product page and footer keep their original Tailwind markup. Both read the same design tokens, so they look like one site. (`tokens.css` had a stray character on its first line, so none of its variables applied before this branch; fixing it is what makes the storefront match the intended design.)
12. **Owner claims to confirm**: "Free shipping across India", "30-day returns", and hallmarking copy are seeded from the existing storefront and must be confirmed by the owner before launch.
13. **The API is bundled for production** (`tsup`, `@volta/shared` compiled in) into `dist/server.js`, `dist/migrate.js` and `dist/seed.js`. The image runs plain `node`; migrations and the first-owner seed run as Cloud Run jobs from the same image (see `infra/deploy.md`).
14. **Photos are public files in a bucket** served from `storage.googleapis.com/<bucket>`; the API only writes them. The site's content-security policy allows that one host and nothing else third-party.
15. **The 3D lighting map is self-hosted** (`apps/storefront/public/hdri/studio_small_03_1k.hdr`, CC0, Poly Haven via `pmndrs/drei-assets`), because the default loads from a CDN that the policy blocks.
16. **Enquiry mode only.** `settings.commerce.mode` has a `shop` value in the schema but there is no cart or checkout yet; product pages show "Enquire on WhatsApp" (hidden until a WhatsApp number is set) and cards show no cart or wishlist buttons.
17. **"Complete the look" = pieces from other categories; "You may also like" = the same category first.** Simple, automatic rule; there is no per-product curation yet.
18. **Every piece of shop wording has one home.** Page content lives in page blocks; shop-wide things in Site & Globals (header, announcement, trust, footer, business info); and the small leftovers (button names, empty-state and 404 messages) in **Text & labels** (`labelSpecs` in `packages/shared/src/globals.ts`, which drives the schema, the standard wording and the admin form). The admin's **Site Guide** lists every part of the shop with the screen that controls it. A new hard-coded string in the storefront should become a label or a block field instead.
19. **A filter only does something once products carry values for it.** Filters are defined under Filters; each product ticks its values in the product form (`attributes`). The shop sidebar shows a filter's options for the products in view.
20. **Reviews are moderated, never written.** The admin can show, hide, feature or delete a review but cannot create or edit one (`POST/PUT /reviews` do not exist), so every review on the shop is genuine. There is no customer review form yet; until one exists the Reviews screen is empty and the shop shows no reviews. A form (public submit → "waiting" → owner shows it) is the next step if wanted. See `docs/cms/admin-ux.md` for the admin design rules.
