# Prompt 1: Frontend review (run first)

Paste everything below the line into a fresh Claude Code session opened in the repo root.
It is **read-only**. The output is `docs/cms/frontend-review.md`, which Prompt 2 depends on.

---

You are a senior full-stack engineer. Review the existing Volta storefront (Vite + React 18 + react-router v6 +
framer-motion + GSAP + Lenis + three/R3F, Tailwind + hand-written CSS). It is a static SPA: all content is
hardcoded in source files. Your job is to understand it completely so a CMS and backend can be designed around it.
**Do not change any code.** Write one file: `docs/cms/frontend-review.md`.

## How to work
1. Read every file under `src/` and `index.html`, `tailwind.config.js`, `vite.config.js`, `public/photos/CREDITS.md`.
   Do not sample. Use `git log` to see what changed recently.
2. Trace every piece of text, number, image, link and list that a shop owner might want to change.
   For each, record where it lives now (file + line) and what it would become in a CMS.
3. Verify claims by grep or by running `npm run build` and `npm run dev`. Mark anything you did not verify as "unverified".

## Output sections (use exactly these headings)

### 1. Route and page map
Every route in `App.jsx`, every `ROUTES.*` entry in `src/constants/routes.js`, and whether each target page exists.
List links that resolve to the catch-all instead of a real page.

### 2. Section inventory (the heart of the review)
A table of every homepage / page section and shared layout piece (announcement bar, header, mobile dock, hero,
shop-by-category, best sellers, trust bar, idols section, collection showcase, jewellery box, footer, product page
blocks, collections page blocks). Columns:
`Section | Component file | Data source file | Editable fields (name, type, required?) | Repeatable items? | Notes`.
Treat each section as a future CMS "block type" and list its fields precisely (text, rich text, image + alt, link,
number, enum, list of items, product reference, collection reference, media/video).

### 3. Content model (entities)
For each entity the site implies, list fields, relations and validations:
products (incl. idol size options: height / weight / price / mrp), categories, collections,
facets/filters (material, colour, style), reviews/testimonials, menus/navigation, announcements, trust items,
media, site settings (brand, contact, social, shipping/return copy, pincode check), SEO per page/product.
State how `products.js`, `data/collections.js`, `data/home/*.js`, `images.js` and `testimonials.js` overlap or conflict.

### 4. Data defects to fix during migration
Concrete, verified bugs/inconsistencies. Already suspected (confirm each, add more):
- `data/collections.js` and `data/home/collection-showcase.js` link to `/product/women-01…13`, which do not exist in `products.js`.
- No earrings exist in `products.js`, yet earrings are advertised in hero, categories, filters.
- Category keys differ across files (`idols` vs `silver-god-idols`, `bracelets` present in some places and absent in others).
- Featured idol is ₹18,500 in `silver-idols.js` but the catalogue prices Ganesha 4" at ₹7,499.
- Placeholder copy and prices ("Product Name 01", price 0) and *sample* testimonials presented as customer reviews.
- `ROUTES.bag/wishlist/search/about/blogs/help` are linked but no such routes exist; `*` renders Home (no 404).
- `onAddToBag` / `onToggleWishlist` are no-op stubs: there is no cart, checkout or wishlist.
- Images: Unsplash hotlinks plus stand-in photos; real brand photography is not in the repo.

### 5. Code-quality and structure findings
Dead or duplicate code (e.g. two `ProductCard`s, `*Legacy` files, unreferenced `Cursor`, `Ring3D`, `TiltCard`),
mixed folder conventions, oversized files (`Product.jsx`), hardcoded copy inside JSX, accessibility, performance
(6 Google font families, image sizes, 3D bundle), SEO (SPA with no SSR/prerender, per-page meta).
Rank by severity. For each, say whether to fix before, during, or after the CMS work.

### 6. Design system extract (needed so the admin matches the storefront)
Colour tokens, typography, spacing, radii, shadows, motion, button/input/card patterns, icon style, from
`src/styles/tokens.css`, `src/index.css`, `tailwind.config.js`, `components/ui/*`. Give exact values.

### 7. What must stay visually and behaviourally identical
Animations and interactions that depend on specific DOM/props (ScrollChain, pinned sections, hero panels,
route curtain, shared transitions) and so constrain how CMS data can feed them.

### 8. Open questions for the owner
Only decisions that genuinely block design (e.g. do we sell online or enquiry-only; payment gateway; COD).
Give your recommended default for each.

Finish with a 10-line summary and the three highest-risk findings.
