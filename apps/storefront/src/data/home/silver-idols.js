import { ROUTES } from '../../constants/routes.js'

/**
 * @typedef {{ src: string, alt: string, width?: number, height?: number, srcSet?: string }} IdolImage
 * @typedef {{ id: string, name: string, href: string, price: number | null, spec?: string, studioImage: IdolImage, closeUpImage?: IdolImage }} Idol
 * @typedef {Idol & { kicker: string, image: IdolImage, specLine: string }} FeaturedIdolData
 */

// Names and prices come from the design brief. Replace with real catalogue data.
// Links point at the closest existing catalogue products (src/products.js) so they resolve today.
// NOTE: the catalogue lists these deities at different prices (e.g. Ganesha 4 inch is ₹7,499); reconcile before launch.
// Images are free-to-use Unsplash STAND-IN photos in /public/photos/idols (see public/photos/CREDITS.md). They are NOT photos of
// the actual silver pieces or exact deities named; replace with real product photography. Specs: studio shots on a transparent or tonal-matched background
// ~900 x 1080 (5:6); close-ups the same ratio; the pedestal shot ~1400 x 850 with its backdrop matched to #F6F4EF.

/** Show a soft contact shadow under the idol? Enable for transparent cut-outs; disable if the photos have a baked-in shadow. */
export const CONTACT_SHADOW = false

/** 'cover' fills the arch (right for full photos); 'contain' keeps a cut-out small and centred with padding. */
export const ARCH_IMAGE_FIT = 'cover'

/** @type {FeaturedIdolData} */
export const featuredIdol = {
  id: 'siddhivinayak-ganesha',
  kicker: 'SACRED SILVER COLLECTION',
  name: '925 Silver Siddhivinayak Ganesha Idol',
  href: ROUTES.product('ganesha-silver-idol'),
  price: 18500,
  specLine: 'Handcrafted 925 Hallmarked Silver',
  image: { src: '/photos/idols/featured.jpg', alt: 'Ornate silver shrine with a Ganesha idol', width: 1400, height: 850 },
  studioImage: { src: '/placeholders/idols-featured.svg', alt: '' },
}

const arch = (n, id, name, price, slug) => ({
  id, name, price, href: ROUTES.product(slug), spec: '925 Silver',
  studioImage: { src: `/photos/idols/arch-${n}.jpg`, alt: name, width: 900, height: 1080 },
  closeUpImage: { src: `/photos/idols/arch-${n}-detail.jpg`, alt: `${name}, close-up of the detailing`, width: 900, height: 1080 },
})

/** @type {Idol[]} */
export const archIdols = [
  arch(1, 'silver-lakshmi', 'Silver Lakshmi Idol', 12400, 'lakshmi-silver-idol'),
  arch(2, 'silver-radha-krishna', 'Silver Radha Krishna Idol', 16800, 'krishna-silver-idol'),
  arch(3, 'silver-tirupati-balaji', 'Silver Tirupati Balaji Idol', 14200, 'balaji-silver-idol'),
  arch(4, 'silver-nataraja', 'Silver Nataraja Idol', 15600, 'shiva-silver-idol'),
]
export const ALL_IDOLS_HREF = ROUTES.collection('silver-god-idols')
