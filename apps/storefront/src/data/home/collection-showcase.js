import { ROUTES } from '../../constants/routes.js'

/**
 * @typedef {{ src: string, alt: string, srcSet?: string }} Img
 * @typedef {{ id: string, name: string, href: string, category: string, price: number, studioImage: Img, onModelImage?: Img }} ShowcaseProduct
 * @typedef {{ id: string, label: string, heading: string, exploreLabel: string, exploreHref: string, switcherImage?: Img,
 *   filters: {id: string, label: string}[], products: ShowcaseProduct[] }} Collection
 */

// ALL NAMES AND PRICES BELOW ARE PLACEHOLDERS. Images are free-to-use stock photos in /public/photos/showcase (see public/photos/CREDITS.md);
// studio shots are generic per category, on-model photos rotate per product. Replace with real product photography.
const ON_MODEL_COUNT = 4
const mk = (n, category, name, price, kind) => ({
  id: `women-${String(n).padStart(2, '0')}`,
  name,
  href: ROUTES.product(`women-${String(n).padStart(2, '0')}`),
  category,
  price,
  studioImage: { src: `/photos/showcase/studio-${kind}.jpg`, alt: name },
  onModelImage: { src: `/photos/showcase/onmodel-women-${(n % ON_MODEL_COUNT) + 1}.jpg`, alt: `${name} worn on a model` },
})

/** @type {Collection[]} */
export const collections = [
  {
    id: 'signature', label: 'COLLECTION', heading: 'OUR COLLECTION', exploreLabel: 'EXPLORE COLLECTION', exploreHref: ROUTES.collections,
    filters: [{ id: 'all', label: 'ALL' }, { id: 'rings', label: 'RINGS' }, { id: 'necklaces', label: 'NECKLACES' }, { id: 'earrings', label: 'EARRINGS' }, { id: 'bracelets', label: 'BRACELETS' }],
    products: [
      mk(1, 'rings', 'Stackable Ring', 3200, 'ring'),
      mk(2, 'necklaces', 'Layered Necklace', 5400, 'necklace'),
      mk(3, 'earrings', 'Hoop Earrings', 2900, 'earrings'),
      mk(4, 'bracelets', 'Chain Bracelet', 3600, 'bracelet'),
      mk(5, 'rings', 'Twist Ring', 3400, 'ring'),
      mk(6, 'necklaces', 'Pendant Necklace', 4800, 'necklace'),
      mk(7, 'earrings', 'Stud Earrings', 2400, 'earrings'),
      mk(8, 'bracelets', 'Bangle', 4100, 'bracelet'),
      mk(9, 'earrings', 'Drop Earrings', 3300, 'earrings'),
      mk(10, 'necklaces', 'Choker', 4500, 'necklace'),
      mk(11, 'rings', 'Dome Ring', 3700, 'ring'),
      mk(12, 'bracelets', 'Tennis Bracelet', 4400, 'bracelet'),
      mk(13, 'earrings', 'Huggie Earrings', 2700, 'earrings'),
    ],
  },
]
