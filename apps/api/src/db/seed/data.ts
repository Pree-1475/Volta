// Catalogue content for the first run. Prices are the catalogue's own; there are no invented discounts, ratings or reviews.

export const finishesGroup = {
  label: 'Finish',
  values: [
    { label: 'Yellow Gold', swatch: '#D4AF37' },
    { label: 'Rose Gold', swatch: '#E0BFB8' },
  ],
}

export const jewelCare =
  'Store your {name} in the soft pouch provided. Avoid direct contact with perfume, water, and harsh chemicals. Wipe gently with a dry microfibre cloth after wear.'
export const jewelCert = '18K gold-plated over skin-friendly brass with an anti-tarnish coat.'
export const idolCare =
  'Clean your {name} ({purity} silver, {weight}g, {height}") gently with a dry soft cloth. Avoid abrasive polishes to preserve the temple finish.'
export const idolCert = 'Hallmarked {purity} silver. Weight {weight}g, height {height}".'


export const catDefs = [
  {
    slug: 'rings',
    name: 'Rings',
    description: '18K gold-plated rings crafted for everyday elegance.',
    img: 'categories/rings.jpg',
    status: 'active' as const,
    sortOrder: 0,
    optionGroups: [{ label: 'Ring Size', values: ['12', '13', '14', '15', '16', '17'].map((s) => ({ label: s })) }, finishesGroup],
    careText: jewelCare,
    certificateText: jewelCert,
  },
  {
    slug: 'necklaces',
    name: 'Necklaces',
    description: 'Layered chains and pendants in 18K gold plating.',
    img: 'categories/necklaces.jpg',
    status: 'active' as const,
    sortOrder: 1,
    optionGroups: [{ label: 'Chain Length', values: ['16"', '18"', '20"'].map((s) => ({ label: s })) }, finishesGroup],
    careText: jewelCare,
    certificateText: jewelCert,
  },
  {
    slug: 'bracelets',
    name: 'Bracelets',
    description: 'Cuffs, tennis bands, and everyday link bracelets.',
    img: 'showcase/studio-bracelet.jpg',
    status: 'active' as const,
    sortOrder: 2,
    optionGroups: [{ label: 'Length', values: ['6.5"', '7"', '7.5"'].map((s) => ({ label: s })) }, finishesGroup],
    careText: jewelCare,
    certificateText: jewelCert,
  },
  {
    slug: 'silver-god-idols',
    name: 'Silver God Idols',
    description: 'Hallmarked pure & sterling silver idols by temple artisans.',
    img: 'categories/silver-god-idols.jpg',
    status: 'active' as const,
    sortOrder: 3,
    optionGroups: [],
    careText: idolCare,
    certificateText: idolCert,
  },
  {
    slug: 'earrings',
    name: 'Earrings',
    description: 'Coming soon.',
    img: 'categories/earrings.jpg',
    status: 'draft' as const,
    sortOrder: 4,
    optionGroups: [finishesGroup],
    careText: jewelCare,
    certificateText: jewelCert,
  },
]


export const jewelItems = [
  { slug: 'vesenti-twist-ring', name: 'Vesenti Twist Ring', cat: 'rings', price: 799, imgIdx: 1, style: 'Minimal', desc: 'Our signature twisted band, finished in 18K gold plating with an anti-tarnish coat. Light, skin-friendly and made for every day.' },
  { slug: 'solitaire-halo-ring', name: 'Solitaire Halo Ring', cat: 'rings', price: 1299, imgIdx: 2, style: 'Everyday', desc: 'A sparkling solitaire ringed by a halo of tiny stones on a split shank. Everyday luxury in 18K gold plating.' },
  { slug: 'petal-cocktail-ring', name: 'Petal Cocktail Ring', cat: 'rings', price: 1499, imgIdx: 3, style: 'Statement', desc: 'A flower of pear-cut purple and amber stones around a bright centre. A statement ring that stays comfortable all day.' },
  { slug: 'classic-band-ring', name: 'Classic Band Ring', cat: 'rings', price: 499, imgIdx: 4, style: 'Minimal', desc: 'A slim, polished stacking band. Wear it alone or layered, in skin-friendly 18K gold plating.' },
  { slug: 'serpent-cuff-bracelet', name: 'Serpent Cuff Bracelet', cat: 'bracelets', price: 1499, imgIdx: 5, style: 'Statement', desc: 'A scalloped cuff with a continuous band of tiny stones that catches the light with every movement.' },
  { slug: 'infinity-chain-bracelet', name: 'Infinity Chain Bracelet', cat: 'bracelets', price: 899, imgIdx: 6, style: 'Everyday', desc: 'Interlocking infinity links on a fine chain with an adjustable clasp. Light enough to forget you are wearing it.' },
  { slug: 'paisley-tennis-bracelet', name: 'Paisley Tennis Bracelet', cat: 'bracelets', price: 1999, imgIdx: 7, style: 'Statement', desc: 'Paisley motifs set with sparkling stones on a flexible tennis-style band. Anti-tarnish and skin-friendly.' },
  { slug: 'everyday-link-bracelet', name: 'Everyday Link Bracelet', cat: 'bracelets', price: 699, imgIdx: 8, style: 'Minimal', desc: 'Clean polished links with a secure lobster clasp. The easiest bracelet to wear with everything.' },
  { slug: 'crescent-moon-necklace', name: 'Crescent Moon Necklace', cat: 'necklaces', price: 1799, imgIdx: 1, style: 'Everyday', desc: 'A layered necklace pairing a studded crescent with a faceted blue stone, sitting softly at the collarbone.' },
  { slug: 'pearl-drop-necklace', name: 'Pearl Drop Necklace', cat: 'necklaces', price: 1299, imgIdx: 2, style: 'Minimal', desc: 'Lustrous pearl-finish beads on a gold plated clasp. Classic, light and easy to dress up or down.' },
  { slug: 'heart-pendant-necklace', name: 'Heart Pendant Necklace', cat: 'necklaces', price: 999, imgIdx: 3, style: 'Everyday', desc: 'An open heart outlined in sparkling stones on a fine, anti-tarnish chain.' },
  { slug: 'temple-layered-necklace', name: 'Temple Layered Necklace', cat: 'necklaces', price: 2999, imgIdx: 4, style: 'Temple', desc: 'A traditional temple-style necklace with ruby-toned stones and a matching pair of studs, in rich 18K gold plating.' },
]


export const IDOL_SIZES = { 2: { price: 2499, g: 28 }, 4: { price: 7499, g: 85 }, 6: { price: 17999, g: 190 } } as const
export const endNine = (n: number) => Math.round(n / 100) * 100 - 1
export const idolDefs = [
  { slug: 'ganesha-silver-idol', deity: 'Ganesha', purity: 999, f: 1, arch: 1, desc: 'Lord Ganesha seated in a calm, blessing pose. Handcrafted by temple artisans in hallmarked pure silver, with fine detailing on the crown and robes.' },
  { slug: 'lakshmi-silver-idol', deity: 'Lakshmi', purity: 999, f: 1.1, arch: 2, desc: 'Goddess Lakshmi on an open lotus, holding gold-toned lotuses. Handcrafted by temple artisans in hallmarked pure silver.' },
  { slug: 'krishna-silver-idol', deity: 'Krishna', purity: 925, f: 1.05, arch: 3, desc: 'Krishna playing the flute in his classic tribhanga pose, handcrafted by temple artisans in hallmarked 925 silver.' },
  { slug: 'shiva-silver-idol', deity: 'Shiva', purity: 925, f: 1.2, arch: 4, desc: 'Lord Shiva in meditation with the crescent moon and flowing Ganga. Handcrafted in hallmarked 925 silver by temple artisans.' },
  { slug: 'durga-silver-idol', deity: 'Durga', purity: 925, f: 1.25, arch: 1, desc: 'Maa Durga astride her lion with all weapons raised. Handcrafted by temple artisans in hallmarked 925 silver.' },
  { slug: 'hanuman-silver-idol', deity: 'Hanuman', purity: 925, f: 1, arch: 2, desc: 'Hanuman in devotion, hands folded in prayer. Handcrafted by temple artisans in hallmarked 925 silver.' },
  { slug: 'balaji-silver-idol', deity: 'Balaji', purity: 999, f: 1.3, arch: 3, desc: 'Lord Balaji (Venkateswara) standing tall with the traditional tilak and crown, in hallmarked pure silver by temple artisans.' },
]


export const filterDefs = [
  { key: 'material', title: 'Material', options: ['18K Gold Plated', 'Pure Silver 999', 'Sterling Silver 925', 'Anti-Tarnish'], sortOrder: 0 },
  { key: 'colour', title: 'Colour', options: ['Yellow Gold', 'Rose Gold', 'Silver'], sortOrder: 1 },
  { key: 'style', title: 'Style', options: ['Everyday', 'Statement', 'Temple', 'Minimal'], sortOrder: 2 },
]

export const colDefs = [
  {
    slug: 'best-sellers',
    title: 'Best Sellers',
    description: 'Our most-loved pieces.',
    type: 'manual' as const,
    filterable: true,
    sortOrder: 0,
    productSlugs: ['vesenti-twist-ring', 'solitaire-halo-ring', 'crescent-moon-necklace', 'serpent-cuff-bracelet', 'ganesha-silver-idol'],
  },
  {
    slug: 'new-arrivals',
    title: 'New Arrivals',
    description: 'Freshly crafted pieces.',
    type: 'manual' as const,
    filterable: true,
    sortOrder: 1,
    productSlugs: ['petal-cocktail-ring', 'paisley-tennis-bracelet', 'temple-layered-necklace', 'lakshmi-silver-idol'],
  },
  {
    slug: 'signature',
    title: 'Signature',
    description: 'Curated signature pieces.',
    type: 'manual' as const,
    filterable: false,
    sortOrder: 2,
    productSlugs: ['vesenti-twist-ring', 'pearl-drop-necklace', 'infinity-chain-bracelet', 'classic-band-ring'],
  },
  {
    slug: 'sacred-idols',
    title: 'Sacred Idols',
    description: 'Handcrafted pure & sterling silver idols.',
    type: 'smart' as const,
    filterable: false,
    sortOrder: 3,
    rule: { categorySlugs: ['silver-god-idols'], attributes: {}, badge: null, minPrice: null, maxPrice: null },
    productSlugs: [],
  },
]

