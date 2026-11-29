import { ROUTES, CATEGORY_SLUGS } from '../../constants/routes.js'

/** @typedef {{ slug: string, label: string, href: string, image: { src: string, alt: string } }} CategoryItem */

// Photos: free-to-use Unsplash / Pexels images in /public/photos/categories (see public/photos/CREDITS.md). Order matters: Rings, Necklaces, Earrings, Men, Women, Silver God Idols.
const item = (slug, label) => ({
  slug, label, href: ROUTES.collection(slug),
  image: { src: `/photos/categories/${slug}.jpg`, alt: label },
})

/** @type {CategoryItem[]} */
export const categories = [
  item(CATEGORY_SLUGS.rings, 'Rings'),
  item(CATEGORY_SLUGS.necklaces, 'Necklaces'),
  item(CATEGORY_SLUGS.earrings, 'Earrings'),
  item(CATEGORY_SLUGS.men, 'Men'),
  item(CATEGORY_SLUGS.women, 'Women'),
  item(CATEGORY_SLUGS.silverGodIdols, 'Silver God Idols'),
]
