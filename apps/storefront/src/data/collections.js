import { products as catalogProducts } from '../products.js'
import { ROUTES } from '../constants/routes.js'

/**
 * Collections page catalog & editorial data.
 * Reuses real product IDs from src/products.js so clicking any card opens its /product/:id page,
 * paired with local /public/photos/* imagery and facet metadata for sidebar + pill filtering.
 */

export const HERO_QUICK_LINKS = [
  { slug: 'rings', label: 'Rings', desc: 'Sculpted 18K gold-plated bands & solitaires' },
  { slug: 'necklaces', label: 'Necklaces', desc: 'Layered chains, chokers & pendants' },
  { slug: 'earrings', label: 'Earrings', desc: 'Everyday hoops, studs & statement drops' },
  { slug: 'bracelets', label: 'Bracelets', desc: 'Fine links, cuffs & tennis bracelets' },
  { slug: 'silver-god-idols', label: 'Silver Idols', desc: 'BIS hallmarked 999 & 925 silver deities' },
  { slug: 'all', label: 'All Jewelry', desc: 'Explore the complete Volta collection' },
]

export const PILL_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'rings', label: 'Rings' },
  { id: 'necklaces', label: 'Necklaces' },
  { id: 'earrings', label: 'Earrings' },
  { id: 'bracelets', label: 'Bracelets' },
  { id: 'silver-god-idols', label: 'Silver Idols' },
]

export const SIDEBAR_GROUPS = [
  {
    key: 'material',
    title: 'Material',
    options: ['18K Gold Plated', 'Pure Silver 999', 'Sterling Silver 925', 'Anti-Tarnish'],
  },
  {
    key: 'colour',
    title: 'Colour',
    options: ['Yellow Gold', 'Rose Gold', 'Silver'],
  },
  {
    key: 'category',
    title: 'Jewellery',
    options: [
      { value: 'rings', label: 'Rings' },
      { value: 'necklaces', label: 'Necklaces' },
      { value: 'earrings', label: 'Earrings' },
      { value: 'bracelets', label: 'Bracelets' },
      { value: 'silver-god-idols', label: 'Silver Idols' },
    ],
  },
  {
    key: 'style',
    title: 'Style',
    options: ['Everyday', 'Statement', 'Temple', 'Minimal'],
  },
  {
    key: 'collection',
    title: 'Collection',
    options: ['Signature', 'Best Sellers', 'New Arrivals', 'Sacred Idols'],
  },
]

export const EDITORIAL_TILES = [
  {
    afterIndex: 6,
    id: 'classic-collection',
    title: 'Classic',
    italic: 'Collection',
    body: 'Sculpted 18K gold-plated silhouettes designed to layer effortlessly from morning to evening.',
    image: '/photos/showcase/onmodel-women-1.jpg',
    alt: 'Model wearing classic gold-plated jewelry',
    href: '/collections/rings',
  },
  {
    afterIndex: 14,
    id: 'handcrafted-gold',
    title: 'Handcrafted',
    italic: 'Glow',
    body: 'Skin-friendly, water-resistant anti-tarnish finishes crafted for everyday comfort and lasting shine.',
    image: '/photos/showcase/onmodel-women-2.jpg',
    alt: 'Warm gold-plated jewelry worn on skin',
    href: '/collections/necklaces',
  },
  {
    afterIndex: 22,
    id: 'pure-silver-idols',
    title: 'Pure Silver',
    italic: 'Devotion',
    body: 'Hand-finished by temple artisans in BIS hallmarked 999 and 925 silver for your sacred space.',
    image: '/photos/idols/featured.jpg',
    alt: 'Handcrafted pure silver god idol',
    href: '/collections/silver-god-idols',
  },
]

const localPhotos = (n) => {
  const id = String(((n - 1) % 8) + 1).padStart(2, '0')
  return [
    { src: `/photos/products/product-${id}-1.jpg`, alt: 'Volta jewelry' },
    { src: `/photos/products/product-${id}-2.jpg`, alt: 'Volta jewelry detail' },
    { src: `/photos/products/product-${id}-3.jpg`, alt: 'Volta jewelry close-up' },
  ]
}

const catToSlug = (c) => (c === 'idols' ? 'silver-god-idols' : c)

// Build collection items from real catalogProducts + curated earring & showcase pieces
const baseItems = catalogProducts.map((p, idx) => {
  const slug = catToSlug(p.category)
  const isIdol = p.category === 'idols'
  return {
    id: p.id,
    name: p.name,
    href: ROUTES.product(p.id),
    category: slug,
    price: p.price,
    compareAtPrice: p.mrp,
    rating: p.rating,
    badge: idx % 4 === 0 ? 'new' : undefined,
    material: isIdol
      ? [p.purity === 999 ? 'Pure Silver 999' : 'Sterling Silver 925']
      : ['18K Gold Plated', 'Anti-Tarnish'],
    colour: isIdol ? 'Silver' : idx % 3 === 1 ? 'Rose Gold' : 'Yellow Gold',
    style: isIdol ? 'Temple' : idx % 3 === 0 ? 'Everyday' : idx % 3 === 1 ? 'Minimal' : 'Statement',
    collection: isIdol ? 'Sacred Idols' : idx % 2 === 0 ? 'Best Sellers' : 'Signature',
    images: isIdol
      ? [
          { src: `/photos/idols/arch-${(idx % 4) + 1}.jpg`, alt: p.name },
          { src: `/photos/idols/arch-${(idx % 4) + 1}-detail.jpg`, alt: `${p.name} detail` },
        ]
      : localPhotos(idx + 1),
  }
})

// Add dedicated earrings & extra women's pieces so the Earrings tab & 4-column grid are rich
const extraPieces = [
  {
    id: 'volta-hoop-earrings',
    name: 'Sculpted Hoop Earrings',
    href: ROUTES.product('volta-twist-ring'),
    category: 'earrings',
    price: 1299,
    compareAtPrice: 1799,
    rating: 5,
    badge: 'new',
    material: ['18K Gold Plated', 'Anti-Tarnish'],
    colour: 'Yellow Gold',
    style: 'Everyday',
    collection: 'New Arrivals',
    images: [
      { src: '/photos/hero/earrings-1.jpg', alt: 'Sculpted Hoop Earrings' },
      { src: '/photos/showcase/studio-earrings.jpg', alt: 'Sculpted Hoop Earrings studio' },
    ],
  },
  {
    id: 'volta-stud-earrings',
    name: 'Celestial Stud Earrings',
    href: ROUTES.product('solitaire-halo-ring'),
    category: 'earrings',
    price: 999,
    compareAtPrice: 1399,
    rating: 5,
    material: ['18K Gold Plated', 'Anti-Tarnish'],
    colour: 'Yellow Gold',
    style: 'Minimal',
    collection: 'Best Sellers',
    images: [
      { src: '/photos/hero/earrings-2.jpg', alt: 'Celestial Stud Earrings' },
      { src: '/photos/showcase/onmodel-women-3.jpg', alt: 'Celestial Stud Earrings worn' },
    ],
  },
  {
    id: 'volta-drop-earrings',
    name: 'Pearl Drop Earrings',
    href: ROUTES.product('pearl-drop-necklace'),
    category: 'earrings',
    price: 1499,
    compareAtPrice: 2099,
    rating: 5,
    badge: 'new',
    material: ['18K Gold Plated', 'Anti-Tarnish'],
    colour: 'Rose Gold',
    style: 'Statement',
    collection: 'Signature',
    images: [
      { src: '/photos/hero/earrings-3.jpg', alt: 'Pearl Drop Earrings' },
      { src: '/photos/showcase/onmodel-women-4.jpg', alt: 'Pearl Drop Earrings worn' },
    ],
  },
  {
    id: 'volta-huggie-earrings',
    name: 'Twisted Huggie Hoops',
    href: ROUTES.product('classic-band-ring'),
    category: 'earrings',
    price: 1099,
    compareAtPrice: 1499,
    rating: 4,
    material: ['18K Gold Plated', 'Anti-Tarnish'],
    colour: 'Yellow Gold',
    style: 'Everyday',
    collection: 'New Arrivals',
    images: [
      { src: '/photos/categories/earrings.jpg', alt: 'Twisted Huggie Hoops' },
      { src: '/photos/showcase/studio-earrings.jpg', alt: 'Twisted Huggie Hoops studio' },
    ],
  },
  {
    id: 'volta-layered-choker',
    name: 'Herringbone Layered Choker',
    href: ROUTES.product('crescent-moon-necklace'),
    category: 'necklaces',
    price: 2199,
    compareAtPrice: 2999,
    rating: 5,
    badge: 'new',
    material: ['18K Gold Plated', 'Anti-Tarnish'],
    colour: 'Yellow Gold',
    style: 'Statement',
    collection: 'New Arrivals',
    images: [
      { src: '/photos/hero/necklaces-1.jpg', alt: 'Herringbone Layered Choker' },
      { src: '/photos/showcase/studio-necklace.jpg', alt: 'Herringbone Layered Choker studio' },
    ],
  },
  {
    id: 'volta-dome-ring',
    name: 'Croissant Dome Ring',
    href: ROUTES.product('petal-cocktail-ring'),
    category: 'rings',
    price: 1199,
    compareAtPrice: 1699,
    rating: 5,
    material: ['18K Gold Plated', 'Anti-Tarnish'],
    colour: 'Yellow Gold',
    style: 'Minimal',
    collection: 'New Arrivals',
    images: [
      { src: '/photos/hero/rings-1.jpg', alt: 'Croissant Dome Ring' },
      { src: '/photos/showcase/studio-ring.jpg', alt: 'Croissant Dome Ring studio' },
    ],
  },
  {
    id: 'volta-bangle-cuff',
    name: 'Minimalist Hinged Bangle',
    href: ROUTES.product('serpent-cuff-bracelet'),
    category: 'bracelets',
    price: 1699,
    compareAtPrice: 2399,
    rating: 5,
    material: ['18K Gold Plated', 'Anti-Tarnish'],
    colour: 'Rose Gold',
    style: 'Minimal',
    collection: 'Signature',
    images: [
      { src: '/photos/showcase/studio-bracelet.jpg', alt: 'Minimalist Hinged Bangle' },
      { src: '/photos/products/product-04-1.jpg', alt: 'Minimalist Hinged Bangle detail' },
    ],
  },
]

export const collectionCatalog = [...extraPieces, ...baseItems]
