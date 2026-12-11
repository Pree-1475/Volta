import { products } from '../../products.js'
import { ROUTES } from '../../constants/routes.js'

/**
 * @typedef {{ id: string, name: string, href: string, image: { src: string, alt: string, width?: number, height?: number, srcSet?: string },
 *   price: number | null, compareAtPrice?: number | null }} FeaturedProduct
 */

// CURATION: edit this ordered list to change the 12 products (ids from src/products.js). An entry may also be
// { id, imageIndex } to use a different photo from that product's gallery. Order is interleaved for a good category mix.
export const FEATURED_IDS = [
  'volta-twist-ring', 'crescent-moon-necklace', 'ganesha-silver-idol', 'serpent-cuff-bracelet',
  'petal-cocktail-ring', 'pearl-drop-necklace', 'infinity-chain-bracelet', 'lakshmi-silver-idol',
  'heart-pendant-necklace', { id: 'solitaire-halo-ring', imageIndex: 1 }, 'temple-layered-necklace', 'krishna-silver-idol',
]
export const FEATURED_COUNT = 12

// Unsplash URLs accept a width parameter, so build a real srcset from the catalogue URL.
const withWidth = (url, w) => url.replace(/([?&])w=\d+/, `$1w=${w}`)
const srcSetFor = (url) => (/images\.unsplash\.com/.test(url) ? [400, 600, 800].map((w) => `${withWidth(url, w)} ${w}w`).join(', ') : undefined)

/** Maps a catalogue product to the card shape. compareAtPrice is only set when the catalogue's mrp exceeds the price. */
const toFeatured = (p, imageIndex = 0) => {
  const src = p.images[imageIndex] ?? p.images[0]
  return {
    id: p.id, name: p.name, href: ROUTES.product(p.id),
    image: { src, alt: p.name, width: 750, height: 900, srcSet: srcSetFor(src) },
    price: p.price,
    compareAtPrice: p.mrp && p.mrp > p.price ? p.mrp : undefined,
  }
}

// PLACEHOLDERS: only used if the catalogue cannot supply 12 products. All values are placeholders.
const placeholder = (n) => ({
  id: `placeholder-${n}`, name: `Product Name ${String(n).padStart(2, '0')}`, href: ROUTES.product(`placeholder-${n}`),
  image: { src: `/photos/products/product-0${((n - 1) % 8) + 1}-1.jpg`, alt: `Product Name ${n}`, width: 750, height: 900 },
  price: 0,
})

/** @returns {FeaturedProduct[]} */
export function getFeaturedProducts() {
  const list = FEATURED_IDS.map((entry) => {
    const { id, imageIndex = 0 } = typeof entry === 'string' ? { id: entry } : entry
    const p = products.find((x) => x.id === id)
    return p ? toFeatured(p, imageIndex) : null
  }).filter(Boolean)
  for (let n = list.length + 1; list.length < FEATURED_COUNT; n++) list.push(placeholder(n))
  return list.slice(0, FEATURED_COUNT)
}
