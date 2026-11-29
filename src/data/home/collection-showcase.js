import { ROUTES } from '../../constants/routes.js'

/**
 * @typedef {{ src: string, alt: string, srcSet?: string }} Img
 * @typedef {{ id: string, name: string, href: string, category: string, price: number, studioImage: Img, onModelImage?: Img }} ShowcaseProduct
 * @typedef {{ id: 'men'|'women', label: string, heading: string, exploreLabel: string, exploreHref: string, switcherImage: Img,
 *   filters: {id: string, label: string}[], products: ShowcaseProduct[] }} Collection
 */

// ALL NAMES AND PRICES BELOW ARE PLACEHOLDERS. Images are free-to-use stock photos in /public/photos/showcase (see public/photos/CREDITS.md);
// studio shots are generic per category, on-model photos rotate per product. Replace with real product photography.
// The first four men's items reuse the names/prices from the approved reference; everything else is invented filler.
// Women's filter set (ALL, RINGS, NECKLACES, EARRINGS, BRACELETS) is an assumption: edit `filters` to change it.
const ON_MODEL_COUNT = { men: 2, women: 4 }
const mk = (col, n, category, name, price, kind) => ({
  id: `${col}-${String(n).padStart(2, '0')}`,
  name,
  href: ROUTES.product(`${col}-${String(n).padStart(2, '0')}`),
  category,
  price,
  studioImage: { src: `/photos/showcase/studio-${kind}.jpg`, alt: name },
  onModelImage: { src: `/photos/showcase/onmodel-${col}-${(n % ON_MODEL_COUNT[col]) + 1}.jpg`, alt: `${name} worn on a model` },
})

/** @type {Collection[]} */
export const collections = [
  {
    id: 'men', label: 'MEN', heading: "MEN'S COLLECTION", exploreLabel: "EXPLORE MEN'S COLLECTION", exploreHref: ROUTES.collection('men'),
    switcherImage: { src: '/photos/showcase/switcher-men.jpg', alt: 'Man wearing a gold chain' },
    filters: [{ id: 'all', label: 'ALL' }, { id: 'rings', label: 'RINGS' }, { id: 'chains', label: 'CHAINS' }, { id: 'bracelets', label: 'BRACELETS' }, { id: 'pendants', label: 'PENDANTS' }],
    products: [
      mk('men', 1, 'rings', "Men's Signet Ring", 4500, 'ring'),
      mk('men', 2, 'chains', "Men's Chain Necklace", 8200, 'chain'),
      mk('men', 3, 'bracelets', "Men's Link Bracelet", 6400, 'bracelet'),
      mk('men', 4, 'pendants', "Men's Pendant", 5100, 'pendant'),
      mk('men', 5, 'rings', "Men's Band Ring", 3800, 'ring'),
      mk('men', 6, 'chains', "Men's Curb Chain", 7600, 'chain'),
      mk('men', 7, 'bracelets', "Men's Cuff Bracelet", 5900, 'bracelet'),
      mk('men', 8, 'pendants', "Men's Tag Pendant", 4700, 'pendant'),
      mk('men', 9, 'chains', "Men's Rope Chain", 6900, 'chain'),
      mk('men', 10, 'rings', "Men's Chunky Ring", 5200, 'ring'),
      mk('men', 11, 'bracelets', "Men's Rope Bracelet", 5600, 'bracelet'),
      mk('men', 12, 'pendants', "Men's Coin Pendant", 4900, 'pendant'),
      mk('men', 13, 'chains', "Men's Box Chain", 7200, 'chain'),
    ],
  },
  {
    id: 'women', label: 'WOMEN', heading: "WOMEN'S COLLECTION", exploreLabel: "EXPLORE WOMEN'S COLLECTION", exploreHref: ROUTES.collection('women'),
    switcherImage: { src: '/photos/showcase/switcher-women.jpg', alt: 'Woman wearing gold earrings' },
    filters: [{ id: 'all', label: 'ALL' }, { id: 'rings', label: 'RINGS' }, { id: 'necklaces', label: 'NECKLACES' }, { id: 'earrings', label: 'EARRINGS' }, { id: 'bracelets', label: 'BRACELETS' }],
    products: [
      mk('women', 1, 'rings', "Women's Stackable Ring", 3200, 'ring'),
      mk('women', 2, 'necklaces', "Women's Layered Necklace", 5400, 'necklace'),
      mk('women', 3, 'earrings', "Women's Hoop Earrings", 2900, 'earrings'),
      mk('women', 4, 'bracelets', "Women's Chain Bracelet", 3600, 'bracelet'),
      mk('women', 5, 'rings', "Women's Twist Ring", 3400, 'ring'),
      mk('women', 6, 'necklaces', "Women's Pendant Necklace", 4800, 'necklace'),
      mk('women', 7, 'earrings', "Women's Stud Earrings", 2400, 'earrings'),
      mk('women', 8, 'bracelets', "Women's Bangle", 4100, 'bracelet'),
      mk('women', 9, 'earrings', "Women's Drop Earrings", 3300, 'earrings'),
      mk('women', 10, 'necklaces', "Women's Choker", 4500, 'necklace'),
      mk('women', 11, 'rings', "Women's Dome Ring", 3700, 'ring'),
      mk('women', 12, 'bracelets', "Women's Tennis Bracelet", 4400, 'bracelet'),
      mk('women', 13, 'earrings', "Women's Huggie Earrings", 2700, 'earrings'),
    ],
  },
]
