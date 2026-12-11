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
11. **Storefront Tailwind vs `tokens.css`**: unifying `Product.jsx` and `Footer.jsx` Tailwind styles with `tokens.css` is deferred as out of scope.
12. **Owner claims to confirm**: "Free shipping across India", "30-day returns", and hallmarking copy are seeded from the existing storefront and must be confirmed by the owner before launch.
