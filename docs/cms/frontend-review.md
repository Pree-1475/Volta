# Volta storefront: frontend review

Scope: every file in `src/`, plus `index.html`, `tailwind.config.js`, `vite.config.js`, `public/photos/CREDITS.md`.
Method: read the source, traced imports from `src/main.jsx` with a small reachability script, and ran `npm run build`
(passes, 1060 modules). I did not run the dev server or a browser, so **runtime behaviour is unverified**; everything
below is from reading code. Line numbers are from the current `main` (`fd0bb31`).

## 0. Summary

Volta is a static Vite + React 18 SPA with three routes. All content is hardcoded in JS modules. It contains
**two generations of the site side by side**: a new token-driven homepage + collections page, and an older
Tailwind-styled site (product page, footer, a full legacy homepage) that is partly dead and partly still live.
That split is the main design constraint for the CMS: the data model is clean to derive, but the content sources are
scattered, partly fabricated, and inconsistent.

Three highest-risk findings:
1. **The Collections page invents product attributes.** Colour, style and "collection" membership are assigned by
   array index (`idx % 3`, `idx % 2`), and 7 "extra" products (all the earrings) have fake ids that link to unrelated
   product pages (e.g. *Sculpted Hoop Earrings* → the Volta Twist Ring page). There are no earring products at all.
2. **There is no commerce layer.** Add to Bag, Buy Now, wishlist, newsletter signup and pincode check are stubs
   or fakes. Header links to `/bag`, `/wishlist`, `/search`, `/account`, `/about`, `/blogs` fall through `*` to Home.
3. **Content sources conflict**, including prices (featured Ganesha ₹18,500 on Home vs ₹7,499 for the 4" size in the
   catalogue) and the home showcase links to `/product/women-01…13`, which do not exist.

## 1. Route and page map

`App.jsx:79-83` declares four route patterns:

| Path | Page | Notes |
|---|---|---|
| `/` | `pages/Home.jsx` | New homepage, 8 blocks (see §2) |
| `/collections`, `/collections/:slug` | `pages/Collections.jsx` | Slug only maps to a filter preset; unknown slugs silently show "all" |
| `/product/:id` | `pages/Product.jsx` | Looks up `products.js`; shows "Piece not found" otherwise |
| `*` | `Home` | No 404 page; every bad URL renders the homepage |

`ROUTES` (`constants/routes.js`) entries that point at pages that do not exist (all resolve to Home via `*`):
`bag`, `wishlist`, `search`, `about`, `blogs`. Also `help` and `contact` = `/#contact`, but the only element with
`id="contact"` is in `GiftNewsletter.jsx`, which belongs to the dead legacy homepage, so **those links scroll nowhere**.
`SiteHeader.jsx:60` links to `/account`, which is not in `ROUTES` and has no page. `/collections/best-sellers`
and `/collections/new-arrivals` only work because `Collections.jsx:35-41` special-cases them.
The product breadcrumb (`Product.jsx:196`) links to `/#sacred-idols` and `/?c=<cat>#collections`, anchors that exist only
in legacy sections, so they land at the top of Home.

Static SEO: `index.html` has one title/description/OG set for the whole site. `Collections` and `Product` set
`document.title` client-side only. No per-page meta description, canonical, OG image or structured data.

## 2. Section inventory (future CMS blocks)

Legend: **G** = global (appears on every page), **B** = homepage block.
"Today" is where the content lives now. Field types: `text`, `rich`, `img` (src+alt), `link`, `num`, `enum`, `list`, `prodRef`, `colRef`.

| # | Section | Component | Today | Editable fields | Repeatable | Notes |
|---|---|---|---|---|---|---|
| G1 | Announcement bar | `layout/AnnouncementBar.jsx` | `data/home/announcements.js` | `messages[]`: text, optional link; `intervalMs` (num) | yes, ≥1 | Rotates when ≥2; pauses on hover/focus/hidden tab; id per message |
| G2 | Site header | `layout/SiteHeader.jsx` | links hardcoded `:8-13`; labels, "VOLTA" wordmark, search placeholder hardcoded | wordmark (text or logo img), nav links[] (label, link), search placeholder, help/contact icon links | nav links | Counts `wishlistCount`/`bagCount` are props but `Navbar.jsx:11` passes none, so badges never show |
| G3 | Mobile dock + sheets | `layout/MobileDock.jsx`, `DockSheet.jsx` | reuses `data/home/categories.js`; labels hardcoded | shop sheet categories (from menu), search placeholder, "View all collections" label/link | via menu | Appears after 40px scroll, < 900px |
| G4 | Scroll chain | `layout/ScrollChain.jsx` | prop `pendant` ('bolt'\|'v') | enabled (bool), pendant (enum) | no | Decorative; only on Home |
| G5 | Footer | `components/Footer.jsx` (Tailwind) | link columns `:1-5`, trust items `:6-11`, social `:12-17`, blurb, © line all hardcoded | brand blurb, link columns[] (heading, links[]), social links[] (network, URL), trust items[], copyright, tagline | columns, links, social, trust | **All link hrefs are `#`**; trust items duplicate the TrustBar content in a second place; © year is literal "2026" |
| B1 | Hero (3 panels) | `home/hero/Hero.jsx` + `HeroPanel/HeroMedia/HeroIndicator` | `data/home/hero.js` | panels[3?]: index label, title, link, media = images[≥1] (src, alt) with `intervalMs`, **or** video (webm/mp4 sources + poster + alt), `objectPosition`; CTA text "Shop Now" hardcoded `HeroPanel.jsx:17` | panels; images per panel | Slide timer = min panel interval; sequence is paused off-screen/hidden tab; mobile does not auto-advance. Slide count = max images across panels, so panels need equal-ish image counts |
| B2 | Shop by category | `home/shop-by-category/*` | `data/home/categories.js`; heading/eyebrow defaults in component `:4` | eyebrow, heading, items[]: category ref or custom (label, link, image+alt) | yes | Image fixed 600×800 in markup |
| B3 | Best sellers | `home/best-sellers/BestSellers.jsx` | title/link defaults in component; products from `data/home/placeholder-products.js` (**placeholders**) | title, link label, link href, products (manual list, or source = collection) | products | `FeaturedProducts` carousel logic shared via `ui/ProductCarousel` |
| B4 | Trust bar | `home/trust-bar/TrustBar.jsx` | `data/home/trust-bar.js`; icon SVGs inline in component | items[]: icon (enum: truck, return, shield, hallmark), title, text | yes (4) | Same claims duplicated in Footer and in Product page badges (§3) |
| B5 | Silver idols | `home/silver-idols/IdolsSection.jsx` + `FeaturedIdol`, `ArchCard`, `ScrollProgress` | `data/home/silver-idols.js` | title, "explore more" label + link; featured: kicker, product ref (name/price/href), spec line, wide image; arch items[]: product ref, studio image, close-up image; `contactShadow` (bool), `imageFit` (enum cover/contain) | arch items (4) | Name/price/href are **typed by hand, not read from the catalogue** → drift |
| B6 | Collection showcase | `home/collection-showcase/*` | `data/home/collection-showcase.js` | per collection: label, heading, explore label + link, switcher image, filters[] (id,label), products[] (prodRef + studio image + on-model image) | collections, filters, products | Switcher only renders when >1 collection. **Product ids are fake** (§4) |
| B7 | Jewellery box (newsletter) | `home/jewellery-box/JewelleryBox.jsx` | defaults in component `:9` | eyebrow, title, text, button label, success message, **form destination** | no | `onSubscribe` defaults to a no-op: the form says "Thank you" and discards the email |
| B8 | (unused) Featured products grid | `home/featured-products/*` | `data/home/featured-products.js` | title, CTA label/link, ids[] | products | Not imported anywhere; candidate block type or delete |
| P1 | Collections: hero banner | `pages/Collections.jsx:~107` | image + alt hardcoded; `HERO_QUICK_LINKS` in `data/collections.js` | banner image+alt, title ("volta"), quick links[] (slug, label, desc) | yes | |
| P2 | Collections: filters | `Collections.jsx`, `SIDEBAR_GROUPS`, `PILL_CATEGORIES` | `data/collections.js` | filter groups[] (key, title, options[]), category pills[], sort options (hardcoded `:~190`) | groups, options | Groups are fixed in code; facets must become data-driven |
| P3 | Collections: editorial tiles | `EDITORIAL_TILES` | `data/collections.js:62-95` | tiles[]: position (`afterIndex`), title, italic word, body, image+alt, link | yes (3) | Interleaved at fixed grid positions |
| P4 | Collections: SEO story block | `Collections.jsx:~253` | heading template + 2 paragraphs hardcoded | heading, paragraphs (rich), per category | per collection | Same text for every collection |
| P5 | Product page | `pages/Product.jsx` (474 lines, Tailwind) | product from `products.js`; size lists, finishes, tab copy, badges, shipping copy hardcoded `:14-25, 345-368` | see product entity §3 + per-category option sets + 4 accordion texts + 4 badges + pincode rules | – | Mixes catalogue data, merchandising rules and marketing copy in one file |
| P6 | Not-found | `Product.jsx:~455` | hardcoded | title, button | no | Only for products; no global 404 |

## 3. Content model (entities)

Derived from the code. `*` = used by the UI today.

**Product** (`products.js`)
`id/slug*` (kebab, e.g. `volta-twist-ring`), `name*`, `category*`, `description*`, `material*` (string),
`price*`, `mrp*` (derived: `price*1.4` rounded to …99, not stored), `rating*` (1-5), `reviews*` (count), `images[]*`
(Unsplash URLs, alt = name), `badge` (`new`, derived by `idx % 4` in collections, not stored).
Jewellery: one price. **Idols** also have `deity`, `baseName`, `purity` (999 or 925), `options[]` = {height in inches
(2/4/6), weight g, price, mrp}, default = 4". Price formula in code: base size price × deity factor, ending in 99.
Missing from the model but needed: SKU, stock, status, SEO, tags, variant per ring size/length/finish.

Product-page option sets are **per category in code**, not product data: ring size 12–17, bracelet length 6.5/7/7.5",
necklace length 16/18/20", finishes (Yellow Gold, Rose Gold with swatch + 3D colour + tint). Finish and size do not
affect price or stock; they are visual selectors only.

**Category**: today there are *four different key sets*:
- `products.js`: `rings, bracelets, necklaces, idols`
- `routes.js CATEGORY_SLUGS`: `rings, necklaces, earrings, silverGodIdols` (= `silver-god-idols`)
- `data/home/categories.js`: rings, necklaces, earrings, silver-god-idols (no bracelets)
- `collections.js catToSlug`: maps `idols → silver-god-idols`
Needs: one list (rings, necklaces, earrings, bracelets, silver-god-idols) with name, slug, image, description, order.

**Collection / facet**: Collections page "collection" values (`Signature`, `Best Sellers`, `New Arrivals`,
`Sacred Idols`), colour (`Yellow Gold`, `Rose Gold`, `Silver`), style (`Everyday`, `Statement`, `Temple`, `Minimal`),
material (`18K Gold Plated`, `Pure Silver 999`, `Sterling Silver 925`, `Anti-Tarnish`). These are **assigned by index**
for existing products (see §4); they must become real, editable product attributes.

**Reviews**: `testimonials.js` (name, city, text, product slug) is *sample copy* and is only used by the dead legacy
home. Per-product `rating`/`reviews` counts are invented numbers (`40 + idx*17`). No review UI exists on the product page.

**Navigation**: header links (4), footer columns (12 labels, no URLs), dock sheets, hero/category links.
**Announcements**: 3 messages. **Trust items**: 4 (duplicated in footer and product badges).
**Newsletter subscribers**: none stored.
**Media**: ~100 files in `public/photos` and `public/placeholders` (SVGs from an older design), referenced by string paths,
plus Unsplash URLs in `images.js`. Image alt text is mostly the product name or generated.
**Site settings** (all hardcoded): brand "VOLTA", tagline, currency INR/en-IN (`constants/currency.js`),
free-shipping/30-day-return/hallmark claims (6 places), delivery SLA "3–5 working days", copyright, social links (none real),
contact phone/email (none exist), pincode rules.
**Pincode check** (`Product.jsx:57-85`): fake. ETA = 3 + (sum of digits % 3) working days, skips Sundays; any valid
6-digit pin is "serviceable". Needs a real serviceable-pincode list or courier API.
**SEO per page/product**: none beyond `index.html` + client-set `document.title`.

How sources overlap or conflict:
- `products.js` (19 products) is the only real catalogue. `collections.js` re-derives 19 items from it **and adds 7 fake ones**.
- `data/home/placeholder-products.js` (Best Sellers) uses ids `placeholder-01…` with `Product Name 01`, price 0, which render as "₹0,000".
- `data/home/collection-showcase.js` generates 13 items `women-01…13` with placeholder names/prices (₹2,400-5,400).
- `data/home/silver-idols.js` hand-types 5 idol prices that disagree with `products.js`.
- `data/home/featured-products.js` is the only module that reads the catalogue by id, and it is unused.
- Result: the same idol appears with different prices on Home and on its own product page.

## 4. Data defects to fix during migration

Each confirmed in code unless noted.

1. **Dead product links, home showcase.** `collection-showcase.js` builds hrefs `/product/women-01…13`; `getProduct()` finds none → "Piece not found". (13 cards.)
2. **Dead/misdirected product links, best sellers.** `placeholder-products.js` links to `/product/placeholder-NN`, none exist.
3. **No earrings in the catalogue**, though earrings are a hero panel, a category card, a filter, a pill and quick link. The 4 earring cards on Collections are fake ids whose `href` points to a *ring* or *necklace* page.
4. **Fabricated attributes.** `collections.js:~79-91`: `colour = idx%3===1 ? 'Rose Gold' : 'Yellow Gold'`, `style` and `collection` by `idx` mod, `badge = idx%4===0 ? 'new'`. Filtering by these returns arbitrary results.
5. **Category key mismatch** (see §3) and `Collections.jsx` slug fallthrough: `/collections/bracelets-xyz` shows "all" with no 404.
6. **Idol price drift.** Home: Ganesha ₹18,500 (featured), Lakshmi ₹12,400, Krishna ₹16,800, Balaji ₹14,200, Nataraja ₹15,600 (a deity not in the catalogue; link goes to the Shiva page). Catalogue 4": Ganesha ₹7,499 etc. The file itself notes "reconcile before launch" (`silver-idols.js:11`).
7. **MRP is computed, not stored**: `price*1.4` → "discount" shown on every product is a formula, i.e. a fake sale. Needs a real compare-at price or no strike-through (also an Indian consumer-protection concern for misleading discounts).
8. **Placeholder copy shipped as content**: `Product Name NN`, price 0, "PLACEHOLDER COPY" comments in announcements and trust bar, sample testimonials, "Free shipping across India" and "30-day returns" claims (need the owner's real policy).
9. **Stubs**: `onAddToBag`/`onToggleWishlist` are no-ops in Home and Collections (the Collections wishlist is local state and resets on navigation); Product page `add()` only flips a label; "Buy Now" has no handler; newsletter discards emails; header/dock badge counts never set.
10. **Stock photography presented as the product.** `CREDITS.md`: all photos are Unsplash/Pexels stand-ins and "not the actual silver pieces or exact deities named". Idol images are stand-ins; `images.js` hotlinks Unsplash at runtime for all catalogue product photos (so product pages depend on a third-party CDN). *Licence status per image is unverified; re-check before launch as the credits file says.*
11. **Footer links all `#`**; social links `#`; no real contact details anywhere; `ROUTES.contact` anchors nowhere.
12. **Product page breadcrumb** targets dead anchors (§1).
13. **Two prices on screen for a size change**: product page recomputes from `options`, but card prices elsewhere show only the 4" price with no "from" label.

## 5. Code quality and structure

Ranked. "When" = relative to the CMS work.

| Sev | Finding | Evidence | When |
|---|---|---|---|
| High | **21 of 100 source files are unreachable** from `main.jsx`: `HomeLegacy`, `NavbarLegacy`, legacy `Hero`, `Marquee`, `Categories`, `BestSellers`, `SacredIdols`, `Trending`, `OurWorks`, `Craftsmanship`, `Testimonials`, `GiftNewsletter`, `Odometer`, `Reveal`, `Cursor`, `Ring3D`, `TiltCard`, `FeaturedProducts(.jsx/.css)`, `data/home/featured-products.js`, `testimonials.js` | reachability script from `src/main.jsx` | Before: delete (git history keeps them). Keep nothing "for reference" |
| High | **Two design systems.** New: `tokens.css` + per-section CSS (Cormorant Garamond/Playfair/Inter, white/greige surfaces, accent `#a98a2f`). Old: Tailwind theme (ivory/cream/gold `#B8925A`, Italiana/Jost/DM Sans). Product page, Footer and `body` still use the old one; Home and Collections the new. Visible inconsistency between pages | `tailwind.config.js`, `index.css:11-14` (body = Jost, #FAF6EF), `tokens.css` | During: choose one (recommend tokens.css) and port Product + Footer |
| High | **Two `ProductCard`s** with different props/looks: `components/ProductCard.jsx` (old, used by Product page for related items) and `components/ui/ProductCard.jsx` (new) | `Product.jsx:5`, `Collections.jsx:3` | During: unify so the CMS has one product-card contract |
| High | **Catalogue is the wrong shape for the UI.** Product cards in three places (best sellers, showcase, collections) each take a different object shape (`image`/`images`/`studioImage`, `href`/`id`, `compareAtPrice`/`mrp`) | `placeholder-products.js`, `collection-showcase.js`, `collections.js` | During: define one `ProductSummary` API type and adapt once |
| Med | `Product.jsx` is 474 lines mixing data lookups, option rules, a fake pincode service, 3D model slot, accordions, and copy | file | During: split into `ProductGallery`, `ProductOptions`, `PincodeChecker`, `ProductDetails` |
| Med | **Hardcoded copy in JSX** (header, footer, hero CTA, product accordions, SEO block, sort labels, empty states, aria labels) | §2 | During: copy that an owner should edit moves to CMS; UI chrome labels stay in code |
| Med | Image paths built by string convention (`/photos/products/product-${id}-1.jpg`, `arch-${n}-detail.jpg`) | `placeholder-products.js`, `silver-idols.js`, `collections.js` | During: replaced by media refs |
| Med | `ROUTES` used inconsistently; some links are raw strings (`'/collections/rings'` in `EDITORIAL_TILES`, `'/account'`) | | During |
| Med | **No SSR/prerender**: SEO and social previews see an empty `<div id="root">` | `index.html` | After (phase 6 of plan) |
| Med | **Bundle**: main JS 521 kB (174 kB gz), `ProductModel` 893 kB (244 kB gz, lazy three.js), Vite warns >500 kB. gsap, lenis, three, framer-motion, react-three-fiber are all in the app | build output | After: route-level code splitting; 3D only on product pages that have a model |
| Med | **Fonts**: `index.html` requests 6 families (Cormorant Garamond, Playfair Display, Inter, Italiana, Jost, DM Sans); with one design system this drops to ~3 | `index.html:14` | During |
| Low | `package.json` name is `aurelia` (old brand) | | Anytime |
| Low | Accessibility is a strength (skip link, `aria-live`, focus trapping in sheets, reduced-motion respected in JS and CSS, keyboard-scrollable carousels). Gaps: image `alt` is often the product name or empty; `alt` must become a required CMS field | | – |
| Low | Prices render by two helpers: `inr()` in `products.js` and `formatPrice()` in `lib` | | During: keep `formatPrice`, delete `inr` |
| Info | `public/placeholders/*.svg` (~45 files) are from an older design; unreferenced by the new homepage (not exhaustively checked) | | Before: delete after a grep |

## 6. Design system extract (the admin must match this)

Source of truth for the new design: `src/styles/tokens.css`. The old Tailwind theme is listed after for completeness.

**Colour roles**
- ink `#0d1117`, ink-muted `#8a8f98`, accent (gold) `#a98a2f`, page surface `#ffffff`, category surface `#f6ede3`,
  product surface `#f5f6fa`, track `#f0f1f4`, control border `#d9dce3`, hairline `rgba(13,17,23,.16)`.
- Header control surface `#eee9d9`; trust surface `#eee9d9`; badge red `#d64545`; header line `rgba(13,17,23,.14)`.
- Showcase: bg `#f8f6f2`, surface `#efece6`, ink `#222`, muted `#6f6b65`, border `#d9d5ce`, track `#e3dfd8`.
- Idols: bg `#f6f4ef`, surface `#eae6df`, ink `#1f1f1d`, muted `#7d776c`, price `#857b6c`, hairline `#d8d4cc`.
- Old Tailwind palette: ivory `#FAF6EF`, cream `#F3EBDD`, sand `#E6D8C3`, gold `#B8925A`, ink `#141210`, coal `#1C1A19`.
**Recommendation for admin:** page `#f8f6f2`, surfaces `#ffffff`/`#efece6`, ink `#0d1117`, accent `#a98a2f`, hairline as above.

**Type**: display light = Cormorant Garamond (300-500, italic 400/500); product display = Playfair Display; UI/body = Inter
(300-500). Scale: hero title `clamp(2.25rem, 3.4vw, 3.5rem)`; category heading `clamp(1.75rem, 3vw, 2.75rem)`; best-seller title
`clamp(1.5rem, 2.2vw, 1.875rem)`; eyebrow `0.75rem` (uppercase, wide tracking); product name/price/link `0.8125rem`; small `0.75rem`.
Numerals: `.num` class uses Cormorant lining figures.

**Spacing/layout**: gutter 20px → 32px (≥768) → `clamp(40px, 4vw, 64px)` (≥1024); section padding-y 32px → 44px (≥1024);
card gaps 12 → 14 → 16px; max content width 1380px in old pages; breakpoints 640, 768, 900 (dock), 1024, 1100 (chain).
**Radii**: category card 10px, product card 16px, product control 6px, featured image 12px, trust 10px, showcase 4px, idols CTA 3px;
pills/buttons fully rounded in old pages (`rounded-full`).
**Shadows**: dock `0 8px 24px rgba(13,17,23,.14)`; backdrop `rgba(13,17,23,.45)`; paper grain overlay opacity .04.
**Motion**: ease `cubic-bezier(0.22, 1, 0.36, 1)`; ui 200ms; zoom 600ms; hero fade/zoom 1200ms; featured expand 600ms.
**Buttons/inputs**: new: 6px-radius controls, hairline borders, uppercase small text CTAs with an arrow icon;
old: pill buttons (`bg-ink text-ivory`, hover gold), pill inputs with `focus-visible:ring-gold`.
**Icons**: single-colour inline SVG, 24px grid, stroke 1.5-1.6, round caps/joins (`components/ui/icons.jsx`, locket heart, bag clasp).
**Focus**: `2px solid #B8925A`, offset 3px.
Brand voice: understated luxury; "VOLTA" wordmark in letter-spaced display type; lightning-bolt pendant motif.

## 7. What must stay identical (constraints on CMS data)

- **ScrollChain / pinned sections / Lenis**: `App.jsx` runs Lenis + GSAP ScrollTrigger and calls `ScrollTrigger.refresh()` after route
  changes, image loads and font load (debounced 250 ms). If blocks are fetched asynchronously, **layout height changes after paint**;
  the data layer must render a stable skeleton and trigger the same refresh after content arrives. (Highest technical risk.)
- **Hero**: needs the same panel count semantics (slide count = max images across panels, panel 0 gets `priority` loading).
  Block schema must validate ≥1 image per panel and fix the panel count at 3 on desktop (`Hero.css:2` is `repeat(3, 1fr)`; mobile is a scroll-snap row, so mobile accepts any count).
- **Product card hover behaviours**: cross-fade studio → on-model image (pointer devices only), 2 s image cycling, add-to-bag reveal.
  The API must provide ≥1 image, optionally an on-model image, plus `compareAt`, badge, rating.
- **Idols section**: arch images and close-up toggle assume a fixed aspect (900×1080) and a wide featured image (1400×850) matched to
  `#F6F4EF`. Media library needs per-slot aspect-ratio guidance and crop/focal-point.
- **Route transitions** (`RouteCurtain`, `SharedTransition`, `Preloader`): keyed on router location; shared-element ids are derived from
  product ids via `sharedLayoutId`. Slugs must stay stable between list and detail pages.
- **Reduced motion and focus management** must be preserved (JS paths check `usePrefersReduced`).
- **Prices**: `en-IN` formatting, no decimals, INR; keep.

## 8. Open questions for the owner (with my default)

1. **Sell online or enquiry-only?** Default: ship the CMS first; "Add to Bag" becomes "Enquire / Order on WhatsApp" until checkout is built (a later phase with Razorpay).
2. **Real catalogue**: do the 19 products, 4 prices and idol sizes reflect what you actually sell? Default: import as-is, mark everything `draft` that has placeholder data, fix idol price drift by trusting the catalogue.
3. **Discounts**: is the strike-through (MRP) real? Default: store `compare_at` as an optional real value; remove the `×1.4` fake discount.
4. **Earrings and bracelets**: do you sell them? Default: keep both categories; earrings start empty (hidden from nav until they have products).
5. **Policies/claims**: free shipping, 30-day returns, hallmark/BIS wording. Default: editable in site settings, seeded with current text and flagged "confirm".
6. **Contact details and legal pages** (phone, email, address, privacy, terms, shipping, returns, GST). Default: pages as CMS content, left empty until provided.
7. **Reviews**: collect real ones or hide ratings? Default: hide ratings/review counts until real reviews exist.
8. **One design language**: confirm we standardise on the new token system (Home/Collections) and port Product + Footer to it.
