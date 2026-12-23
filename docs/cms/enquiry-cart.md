# Multi-product enquiry basket

## Overview

Customers can add several products to an enquiry basket, choose variants and options on the
product page, change quantities, remove lines, review everything on `/basket`, and send one
consolidated WhatsApp enquiry.

This is an **enquiry basket**, not a checkout or payment cart. No order, payment, customer
account, or server-side enquiry record is created.

## Customer workflow

1. Add a product from a product card ("Add to Bag") or from the product page after choosing a
   variant and options.
2. The header basket button shows the total item count and opens the basket drawer.
3. In the drawer, review lines, change quantities, remove items, open the basket page, or
   continue shopping.
4. On `/basket`, review all lines, clear the basket, or send one consolidated WhatsApp message.
5. WhatsApp opens in a new tab. The basket stays intact so the customer can send it again or
   keep adding products.

## Architecture

Frontend only for basket data:

```
React storefront
  └─ EnquiryCartProvider (React Context + custom hook)
       ├─ cartHelpers.js       line model, ids, operations, totals
       ├─ cartStorage.js       versioned localStorage persistence
       └─ whatsappEnquiry.js   consolidated message + wa.me link
            ├─ CartDrawer      slide-in drawer from the header
            └─ /basket         dedicated basket page
```

The existing individual product enquiry link on the product page is unchanged.

### Key files

| File | Purpose |
| --- | --- |
| `apps/storefront/src/lib/cartHelpers.js` | Pure cart rules and operations |
| `apps/storefront/src/lib/cartStorage.js` | `localStorage` load/save and validation |
| `apps/storefront/src/lib/whatsappEnquiry.js` | Consolidated enquiry text and WhatsApp URL |
| `apps/storefront/src/lib/cart.test.js` | Node test-runner tests for the cart rules |
| `apps/storefront/src/context/EnquiryCartContext.jsx` | Shared state, operations, drawer state |
| `apps/storefront/src/components/cart/CartItem.jsx` | One line, shared by drawer and page |
| `apps/storefront/src/components/cart/CartDrawer.jsx` | Header-triggered drawer with focus trap |
| `apps/storefront/src/components/cart/CartSummary.jsx` | Basket page summary and WhatsApp action |
| `apps/storefront/src/components/cart/cart.css` | Basket and drawer styling from design tokens |
| `apps/storefront/src/pages/Basket.jsx` | `/basket` page |

## Cart data model

Each line is:

```js
{
  id,          // stable id from productId + variant + sorted options
  productId,
  name,
  slug,
  href,        // /product/<slug>
  image,       // thumbnail URL
  variant,     // string or null
  options,     // { [optionLabel]: value }, e.g. { Size: '18' }
  price,       // number or null
  compareAt,   // number or null
  quantity,    // positive whole number, 1..99
  addedAt,     // timestamp
}
```

Rules:

- Same product with the same variant and options increases quantity.
- Same product with a different variant or options creates a separate line.
- Identical lines are merged when restoring stored data.
- Quantities must be positive whole numbers; invalid values are rejected or capped at 99.

## State management and persistence

- State lives in `EnquiryCartProvider` (React Context + `useEnquiryCart` hook), so the header,
  drawer, product cards, product page, and basket page share one source of truth.
- The existing project has no state library, so no dependency was added.
- The basket is saved to `localStorage` under the dedicated key `volta:enquiry-cart` with a
  version number (`version: 1`).
- Restored data is validated: malformed JSON, wrong versions, invalid lines, unsafe links, and
  invalid quantities are ignored without breaking the app.
- Clearing the basket writes an empty basket under its own key only; it never clears other
  browser storage or authentication/session data.
- An invalid stored value leaves the basket empty until the customer adds a product.

## WhatsApp integration

- The consolidated link reuses the existing WhatsApp number from
  `settings.contact.whatsapp` (Admin → Business info) and the same `https://wa.me/<number>?text=`
  convention as the product page.
- The message lists each line with product name, variant, options, price (when present),
  quantity, and the product URL built from the current site origin.
- The message is URL-encoded. Internal product ids are not included.
- An empty basket or a missing WhatsApp number produces no link.
- Opening WhatsApp does not clear the basket.

## Backend involvement

No backend changes are needed for basket state or enquiry submission. The only backend touch is
adding `/basket` to the storefront's app-route list in `apps/api/src/modules/site/meta.ts`, so
the server serves the page with status 200 and a correct title. No database tables, API
contracts, authentication, or admin routes were changed.

## Implementation scope

Implemented:

- Add to Bag on product cards, home best-seller/showcase cards, and the product page.
- Variant and option capture from the product page.
- Quantity updates, individual removal, and clear basket.
- Header basket button with accurate total quantity badge.
- Basket drawer and `/basket` page on shared state.
- Consolidated WhatsApp enquiry.
- Existing individual product enquiry link preserved.
- Unit tests for cart rules, persistence, and message building.

Not implemented (future enhancements):

- Server-side enquiry records, reference IDs, and status tracking.
- Customer detail capture and enquiry history.
- Admin enquiry dashboard or sales assignment.
- Cross-device or cross-browser basket continuity.
- Checkout, payments, and inventory changes.
- Owner-editable cart wording in Admin → Text & labels (current cart strings live in the
  storefront components).

## Testing

```bash
npm test -w @volta/storefront
npm run typecheck
npm test
npm run build
```

The storefront tests use Node's built-in test runner (`node --test`) and cover:

- add, increment, separate variant lines, quantity updates, removal
- persistence in a dedicated storage key, restoring, clearing
- malformed/outdated storage, invalid lines, duplicate merge, quantity cap
- consolidated message content, product links, prices, special characters, long names
- empty basket and missing WhatsApp number guards
