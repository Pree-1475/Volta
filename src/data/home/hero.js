import { ROUTES, CATEGORY_SLUGS } from '../../constants/routes.js'

/**
 * @typedef {{ type: 'video', sources: {src: string, type: string}[], poster: string, alt: string }
 *   | { type: 'images', images: {src: string, alt: string, srcSet?: string, sizes?: string}[], intervalMs?: number }} MediaSource
 * @typedef {{ id: string, index: string, title: string, href: string, media: MediaSource, objectPosition?: string }} HeroPanelConfig
 */

// Photos: free-to-use Unsplash / Pexels images in /public/photos/hero (see public/photos/CREDITS.md). Swap for brand photography or video via `media`, no component changes needed.
// Video example:
//   media: { type: 'video', poster: '/media/rings.jpg', alt: '...', sources: [{ src: '/media/rings.webm', type: 'video/webm' }, { src: '/media/rings.mp4', type: 'video/mp4' }] }
const seq = (name, label) => ({
  type: 'images',
  intervalMs: 5500,
  images: [1, 2, 3].map((n) => ({ src: `/photos/hero/${name}-${n}.jpg`, alt: `${label}: gold plated jewellery, image ${n}` })),
})

/** @type {HeroPanelConfig[]} */
export const heroPanels = [
  { id: 'rings', index: '01', title: 'Rings', href: ROUTES.collection(CATEGORY_SLUGS.rings), media: seq('rings', 'Rings'), objectPosition: '50% 40%' },
  { id: 'necklaces', index: '02', title: 'Necklaces', href: ROUTES.collection(CATEGORY_SLUGS.necklaces), media: seq('necklaces', 'Necklaces'), objectPosition: '50% 40%' },
  { id: 'earrings', index: '03', title: 'Earrings', href: ROUTES.collection(CATEGORY_SLUGS.earrings), media: seq('earrings', 'Earrings'), objectPosition: '50% 40%' },
]
