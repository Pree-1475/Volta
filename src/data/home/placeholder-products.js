import { ROUTES } from '../../constants/routes.js'

/**
 * @typedef {{ id: string, slug: string, name: string, href: string, image: {src: string, alt: string}, images?: {src: string, alt: string}[],
 *   price: number | null, compareAtPrice?: number | null, badge?: 'new' }} Product
 */

// ALL NAMES, PRICES, COMPARE-AT PRICES AND BADGES BELOW ARE PLACEHOLDERS. Images are free-to-use stock photos (public/photos/products, see CREDITS.md).
// price: 0 renders as the placeholder string from constants/currency.js.
// `compareAtPrice` present (even 0) shows the strikethrough state; `badge: 'new'` shows the New label.
const make = (n, extra = {}) => {
  const id = String(n).padStart(2, '0')
  return {
    id: `placeholder-${id}`, slug: `placeholder-${id}`, name: `Product Name ${id}`,
    href: ROUTES.product(`placeholder-${id}`),
    image: { src: `/photos/products/product-${id}-1.jpg`, alt: `Product Name ${id}` },
    // several photos of the SAME product; the card cycles through them every 2s
    images: [
      { src: `/photos/products/product-${id}-1.jpg`, alt: `Product Name ${id}` },
      { src: `/photos/products/product-${id}-2.jpg`, alt: `Product Name ${id}, closer view` },
      { src: `/photos/products/product-${id}-3.jpg`, alt: `Product Name ${id}, close-up detail` },
    ],
    price: 0, ...extra,
  }
}

/** @type {Product[]} */
export const placeholderProducts = [
  make(1, { badge: 'new', compareAtPrice: 0 }),
  make(2, { badge: 'new' }),
  make(3),
  make(4, { badge: 'new', name: 'Product Name 04 With A Longer Placeholder Title To Check Two-Line Clamping' }),
  make(5, { compareAtPrice: 0 }),
  make(6),
  make(7, { compareAtPrice: 0 }),
  make(8, { badge: 'new' }),
]
