// Single source of truth for the Volta catalog. Every section reads from here.
import { images } from './images.js'

export const inr = (n) => '₹' + n.toLocaleString('en-IN')

export const CATEGORY = {
  rings: { key: 'rings', name: 'Rings', label: 'Gold Plated Rings' },
  bracelets: { key: 'bracelets', name: 'Bracelets', label: 'Gold Plated Bracelets' },
  necklaces: { key: 'necklaces', name: 'Necklaces', label: 'Gold Plated Necklaces' },
  idols: { key: 'idols', name: 'God Idols', label: 'Pure Silver Idols' },
}
export const categories = ['rings', 'bracelets', 'necklaces', 'idols'].map((k) => ({
  ...CATEGORY[k],
  imgs: images.categories[k],
}))

const mrpOf = (price) => Math.round((price * 1.4) / 100) * 100 - 1

// ---- gold plated jewelry ----------------------------------------------------
const jewel = (id, name, category, price, rating, reviews, imgKey, description) => ({
  id, name, category,
  material: '18K gold plated, anti-tarnish coating',
  price, mrp: mrpOf(price), rating, reviews,
  images: [images.product[imgKey], ...images.gallery[category]].slice(0, 4),
  description,
})

const jewelry = [
  // Rings — ₹499–₹1,499
  jewel('volta-twist-ring', 'Volta Twist Ring', 'rings', 799, 5, 214, 'ring',
    'Our signature twisted band, finished in 18K gold plating with an anti-tarnish coat. Light, skin-friendly and made for every day.'),
  jewel('solitaire-halo-ring', 'Solitaire Halo Ring', 'rings', 1299, 5, 168, 'ring',
    'A sparkling solitaire ringed by a halo of tiny stones on a split shank. Everyday luxury in 18K gold plating.'),
  jewel('petal-cocktail-ring', 'Petal Cocktail Ring', 'rings', 1499, 4, 96, 'amethyst',
    'A flower of pear-cut purple and amber stones around a bright centre. A statement ring that stays comfortable all day.'),
  jewel('classic-band-ring', 'Classic Band Ring', 'rings', 499, 4, 311, 'ring',
    'A slim, polished stacking band. Wear it alone or layered, in skin-friendly 18K gold plating.'),
  // Bracelets — ₹699–₹1,999
  jewel('serpent-cuff-bracelet', 'Serpent Cuff Bracelet', 'bracelets', 1499, 5, 142, 'goldBracelet',
    'A scalloped cuff with a continuous band of tiny stones that catches the light with every movement.'),
  jewel('infinity-chain-bracelet', 'Infinity Chain Bracelet', 'bracelets', 899, 4, 187, 'silverBracelet',
    'Interlocking infinity links on a fine chain with an adjustable clasp. Light enough to forget you are wearing it.'),
  jewel('paisley-tennis-bracelet', 'Paisley Tennis Bracelet', 'bracelets', 1999, 5, 73, 'goldBracelet',
    'Paisley motifs set with sparkling stones on a flexible tennis-style band. Anti-tarnish and skin-friendly.'),
  jewel('everyday-link-bracelet', 'Everyday Link Bracelet', 'bracelets', 699, 4, 254, 'silverBracelet',
    'Clean polished links with a secure lobster clasp. The easiest bracelet to wear with everything.'),
  // Necklaces — ₹899–₹2,999
  jewel('crescent-moon-necklace', 'Crescent Moon Necklace', 'necklaces', 1799, 5, 129, 'necklace',
    'A layered necklace pairing a studded crescent with a faceted blue stone, sitting softly at the collarbone.'),
  jewel('pearl-drop-necklace', 'Pearl Drop Necklace', 'necklaces', 1299, 5, 118, 'pearl',
    'Lustrous pearl-finish beads on a gold plated clasp. Classic, light and easy to dress up or down.'),
  jewel('heart-pendant-necklace', 'Heart Pendant Necklace', 'necklaces', 999, 4, 203, 'heart',
    'An open heart outlined in sparkling stones on a fine, anti-tarnish chain.'),
  jewel('temple-layered-necklace', 'Temple Layered Necklace', 'necklaces', 2999, 5, 58, 'templeSet',
    'A traditional temple-style necklace with ruby-toned stones and a matching pair of studs, in rich 18K gold plating.'),
]

// ---- pure silver idols ------------------------------------------------------
// Prices/weights for the 2", 4" and 6" sizes; each deity scales them by `f`.
const SIZES = { 2: { price: 2499, g: 28 }, 4: { price: 7499, g: 85 }, 6: { price: 17999, g: 190 } }
const endNine = (n) => Math.round(n / 100) * 100 - 1

const idol = (id, deity, purity, f, idx, blurb) => {
  const options = [2, 4, 6].map((h) => {
    const price = h === 2 && f === 1 ? SIZES[2].price : endNine(SIZES[h].price * f)
    return { height: h, weight: Math.round(SIZES[h].g * f), price, mrp: mrpOf(price) }
  })
  const base = options[1] // listed at 4 inch
  return {
    id,
    deity,
    baseName: `${deity} Silver Idol`,
    name: `${deity} Silver Idol – 4 inch`,
    category: 'idols',
    material: `${purity} ${purity === 999 ? 'pure' : 'sterling'} silver, hallmarked`,
    purity,
    price: base.price, mrp: base.mrp,
    weight: base.weight, height: 4,
    options,
    rating: 5, reviews: 40 + idx * 17,
    images: [images.idols[idx], images.idols[(idx + 1) % 7], images.idols[(idx + 3) % 7]],
    description: blurb,
  }
}

const idols = [
  idol('ganesha-silver-idol', 'Ganesha', 999, 1, 0, 'Lord Ganesha seated in a calm, blessing pose. Handcrafted by temple artisans in hallmarked pure silver, with fine detailing on the crown and robes.'),
  idol('lakshmi-silver-idol', 'Lakshmi', 999, 1.1, 1, 'Goddess Lakshmi on an open lotus, holding gold-toned lotuses. Handcrafted by temple artisans in hallmarked pure silver.'),
  idol('krishna-silver-idol', 'Krishna', 925, 1.05, 2, 'Krishna playing the flute in his classic tribhanga pose, handcrafted by temple artisans in hallmarked 925 silver.'),
  idol('shiva-silver-idol', 'Shiva', 925, 1.2, 3, 'Lord Shiva in meditation with the crescent moon and flowing Ganga. Handcrafted in hallmarked 925 silver by temple artisans.'),
  idol('durga-silver-idol', 'Durga', 925, 1.25, 4, 'Maa Durga astride her lion with all weapons raised. Handcrafted by temple artisans in hallmarked 925 silver.'),
  idol('hanuman-silver-idol', 'Hanuman', 925, 1, 5, 'Hanuman in devotion, hands folded in prayer. Handcrafted by temple artisans in hallmarked 925 silver.'),
  idol('balaji-silver-idol', 'Balaji', 999, 1.3, 6, 'Lord Balaji (Venkateswara) standing tall with the traditional tilak and crown, in hallmarked pure silver by temple artisans.'),
]

export const products = [...jewelry, ...idols]
export const getProduct = (id) => products.find((p) => p.id === id)
export const byCategory = (key) => products.filter((p) => p.category === key)
export const pick = (ids) => ids.map(getProduct)

// curated lists for home-page sections
export const bestSellers = pick([
  'volta-twist-ring', 'serpent-cuff-bracelet', 'crescent-moon-necklace', 'ganesha-silver-idol',
  'petal-cocktail-ring', 'infinity-chain-bracelet', 'lakshmi-silver-idol', 'pearl-drop-necklace',
])
export const works = pick([
  'crescent-moon-necklace', 'serpent-cuff-bracelet', 'petal-cocktail-ring', 'lakshmi-silver-idol',
  'pearl-drop-necklace', 'temple-layered-necklace', 'solitaire-halo-ring',
])
export const silverIdols = idols
