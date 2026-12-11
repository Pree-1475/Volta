// All placeholder imagery lives here. Swap URLs for brand photography later.
const u = (id, w = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`
// same photo, different framing (focal point + zoom) — gives gallery/detail variety
const detail = (id, x, y, z, w = 900) =>
  `${u(id, w)}&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${z}`

const ID = {
  ring: 'photo-1605100804763-247f67b3557e',
  amethyst: 'photo-1602751584552-8ba73aad10e1',
  goldBracelet: 'photo-1611591437281-460bfbe1220a',
  silverBracelet: 'photo-1573408301185-9146fe634ad0',
  necklace: 'photo-1599643478518-a784e5dc4c8f',
  pearl: 'photo-1515562141207-7a88fb7ce338',
  heart: 'photo-1588444837495-c6cfeb53f32d',
  templeSet: 'photo-1601121141461-9d6647bca1ed',
  // TODO: no verified silver-idol photo yet — this temple shot stands in for every idol.
  idol: 'photo-1582510003544-4d00b7f74220',
}

export const images = {
  heroRing: u(ID.ring, 1200),
  // full-bleed hero backdrop (dark gold temple necklace) — placeholder until brand photography
  heroBg: u(ID.templeSet, 1800),
  craft: u(ID.templeSet, 1100),
  // a pearl necklace in its red presentation box, used as the gift-box shot
  gift: u(ID.pearl, 1100),

  // Hero cards
  hero: { necklace: u(ID.necklace), idol: u(ID.idol), ring: u(ID.ring) },

  // Two images per category (left arch, right leaf) for the Categories section
  categories: {
    rings: [u(ID.amethyst, 800), u(ID.ring, 800)],
    bracelets: [u(ID.goldBracelet, 800), u(ID.silverBracelet, 800)],
    necklaces: [u(ID.necklace, 800), u(ID.pearl, 800)],
    idols: [u(ID.idol, 800), detail(ID.idol, 0.55, 0.7, 2, 800)],
  },

  // Bento tiles
  trending: {
    signature: u(ID.templeSet, 1000),
    necklaces: u(ID.necklace),
    rings: u(ID.amethyst),
    idols: u(ID.idol),
  },

  // Primary photo per product key (see products.js)
  product: {
    ring: u(ID.ring), amethyst: u(ID.amethyst),
    goldBracelet: u(ID.goldBracelet), silverBracelet: u(ID.silverBracelet),
    necklace: u(ID.necklace), pearl: u(ID.pearl), heart: u(ID.heart), templeSet: u(ID.templeSet),
  },

  // Extra gallery shots per category (detail crops of the same photos)
  gallery: {
    rings: [detail(ID.ring, 0.5, 0.45, 2.2), detail(ID.amethyst, 0.5, 0.5, 2), u(ID.ring), u(ID.amethyst)],
    bracelets: [detail(ID.goldBracelet, 0.5, 0.5, 2), detail(ID.silverBracelet, 0.5, 0.5, 2), u(ID.goldBracelet), u(ID.silverBracelet)],
    necklaces: [detail(ID.necklace, 0.5, 0.25, 2), detail(ID.pearl, 0.5, 0.5, 2), u(ID.heart), u(ID.templeSet)],
  },

  // One framing per deity so the idol carousel isn't seven identical tiles
  idols: [
    detail(ID.idol, 0.5, 0.55, 1.3, 1000),
    detail(ID.idol, 0.55, 0.75, 2, 1000),
    detail(ID.idol, 0.2, 0.6, 2.2, 1000),
    detail(ID.idol, 0.6, 0.45, 1.6, 1000),
    detail(ID.idol, 0.4, 0.7, 1.8, 1000),
    detail(ID.idol, 0.7, 0.65, 2.2, 1000),
    detail(ID.idol, 0.5, 0.5, 1, 1000),
  ],
}
