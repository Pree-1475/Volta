import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { eq } from 'drizzle-orm'
import { toPaise } from '@volta/shared'
import { loadConfig } from '../../config'
import { createDb } from '../client'
import {
  categories,
  collectionProducts,
  collections,
  filterDefinitions,
  globals,
  media,
  pageVersions,
  pages,
  productMedia,
  productVariants,
  products,
  users,
} from '../schema'
import { hashPassword } from '../../lib/password'
import { createStorage, type Storage } from '../../lib/storage'
import { uploadImage } from '../../modules/media/service'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ASSETS_DIR = path.resolve(__dirname, '../../../seed-assets/photos')

async function ensureMedia(
  db: ReturnType<typeof createDb>['db'],
  storage: Storage,
  relPath: string,
  alt: string,
): Promise<string> {
  const filename = path.basename(relPath)
  const [existing] = await db.select({ id: media.id }).from(media).where(eq(media.filename, filename)).limit(1)
  if (existing) return existing.id
  const buf = await fs.readFile(path.join(ASSETS_DIR, relPath))
  const row = await uploadImage(db, storage, { buffer: buf, filename, mimetype: 'image/jpeg', altDefault: alt })
  return row.id
}

async function main() {
  const config = loadConfig()
  const { db, pool } = createDb(config.DATABASE_URL, config.DB_POOL_MAX)
  const storage = createStorage(config)

  try {
    // 1. Owner user
    const isDev = config.NODE_ENV === 'development' || config.NODE_ENV === 'test'
    const email = process.env.SEED_ADMIN_EMAIL || (isDev ? 'owner@volta.in' : '')
    const password = process.env.SEED_ADMIN_PASSWORD || (isDev ? 'volta-dev-admin' : '')
    if (!email || !password) {
      throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required outside development')
    }
    const [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1)
    let ownerId = existingUser?.id
    if (!existingUser) {
      const [u] = await db
        .insert(users)
        .values({ email, name: 'Volta Owner', role: 'owner', passwordHash: await hashPassword(password) })
        .returning({ id: users.id })
      ownerId = u!.id
      console.log(`Created owner user: ${email}`)
    }

    // 2. Categories
    const finishesGroup = {
      key: 'finish',
      label: 'Finish',
      options: [
        { label: 'Yellow Gold', value: 'yellow-gold', swatch: '#D4AF37' },
        { label: 'Rose Gold', value: 'rose-gold', swatch: '#E0BFB8' },
      ],
    }
    const jewelCare =
      'Store your {name} in the soft pouch provided. Avoid direct contact with perfume, water, and harsh chemicals. Wipe gently with a dry microfibre cloth after wear.'
    const jewelCert = '18K gold-plated over skin-friendly brass with an anti-tarnish coat.'
    const idolCare =
      'Clean your {name} ({purity} silver, {weight}g, {height}") gently with a dry soft cloth. Avoid abrasive polishes to preserve the temple finish.'
    const idolCert = 'Hallmarked {purity} silver. Weight {weight}g, height {height}".'

    const catDefs = [
      {
        slug: 'rings',
        name: 'Rings',
        description: '18K gold-plated rings crafted for everyday elegance.',
        img: 'categories/rings.jpg',
        status: 'active' as const,
        sortOrder: 0,
        optionGroups: [{ key: 'size', label: 'Ring Size', options: ['12', '13', '14', '15', '16', '17'].map((s) => ({ label: s, value: s })) }, finishesGroup],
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
        optionGroups: [{ key: 'length', label: 'Chain Length', options: ['16"', '18"', '20"'].map((s) => ({ label: s, value: s })) }, finishesGroup],
        careText: jewelCare,
        certificateText: jewelCert,
      },
      {
        slug: 'bracelets',
        name: 'Bracelets',
        description: 'Cuffs, tennis bands, and everyday link bracelets.',
        img: 'categories/women.jpg',
        status: 'active' as const,
        sortOrder: 2,
        optionGroups: [{ key: 'length', label: 'Length', options: ['6.5"', '7"', '7.5"'].map((s) => ({ label: s, value: s })) }, finishesGroup],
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

    const catIds = new Map<string, string>()
    for (const c of catDefs) {
      const [existing] = await db.select().from(categories).where(eq(categories.slug, c.slug)).limit(1)
      if (existing) {
        catIds.set(c.slug, existing.id)
      } else {
        const imageId = await ensureMedia(db, storage, c.img, c.name)
        const [row] = await db
          .insert(categories)
          .values({
            slug: c.slug,
            name: c.name,
            description: c.description,
            imageId,
            status: c.status,
            sortOrder: c.sortOrder,
            optionGroups: c.optionGroups,
            careText: c.careText,
            certificateText: c.certificateText,
          })
          .returning({ id: categories.id })
        catIds.set(c.slug, row!.id)
        console.log(`Created category: ${c.slug} (${c.status})`)
      }
    }

    // 3. Products (19 real items: 12 jewellery + 7 idols)
    const jewelItems = [
      { slug: 'volta-twist-ring', name: 'Volta Twist Ring', cat: 'rings', price: 799, imgIdx: 1, style: 'Minimal', desc: 'Our signature twisted band, finished in 18K gold plating with an anti-tarnish coat. Light, skin-friendly and made for every day.' },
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

    const prodIds = new Map<string, string>()

    for (let i = 0; i < jewelItems.length; i++) {
      const item = jewelItems[i]!
      const [existing] = await db.select().from(products).where(eq(products.slug, item.slug)).limit(1)
      if (existing) {
        prodIds.set(item.slug, existing.id)
        continue
      }
      const [p] = await db
        .insert(products)
        .values({
          slug: item.slug,
          name: item.name,
          categoryId: catIds.get(item.cat)!,
          description: item.desc,
          material: '18K gold plated, anti-tarnish coating',
          status: 'active',
          sortOrder: i,
          attributes: { material: ['18K Gold Plated', 'Anti-Tarnish'], style: [item.style] },
        })
        .returning({ id: products.id })
      prodIds.set(item.slug, p!.id)

      await db.insert(productVariants).values({
        productId: p!.id,
        label: 'Standard',
        pricePaise: toPaise(item.price),
        compareAtPaise: null,
        sortOrder: 0,
      })

      const m1 = await ensureMedia(db, storage, `products/product-0${item.imgIdx}-1.jpg`, item.name)
      const m2 = await ensureMedia(db, storage, `products/product-0${item.imgIdx}-2.jpg`, `${item.name} on model`)
      await db.insert(productMedia).values([
        { productId: p!.id, mediaId: m1, alt: item.name, role: 'studio', sortOrder: 0 },
        { productId: p!.id, mediaId: m2, alt: `${item.name} on model`, role: 'on_model', sortOrder: 1 },
      ])
      console.log(`Created product: ${item.slug}`)
    }

    const IDOL_SIZES = { 2: { price: 2499, g: 28 }, 4: { price: 7499, g: 85 }, 6: { price: 17999, g: 190 } } as const
    const endNine = (n: number) => Math.round(n / 100) * 100 - 1
    const idolDefs = [
      { slug: 'ganesha-silver-idol', deity: 'Ganesha', purity: 999, f: 1, arch: 1, desc: 'Lord Ganesha seated in a calm, blessing pose. Handcrafted by temple artisans in hallmarked pure silver, with fine detailing on the crown and robes.' },
      { slug: 'lakshmi-silver-idol', deity: 'Lakshmi', purity: 999, f: 1.1, arch: 2, desc: 'Goddess Lakshmi on an open lotus, holding gold-toned lotuses. Handcrafted by temple artisans in hallmarked pure silver.' },
      { slug: 'krishna-silver-idol', deity: 'Krishna', purity: 925, f: 1.05, arch: 3, desc: 'Krishna playing the flute in his classic tribhanga pose, handcrafted by temple artisans in hallmarked 925 silver.' },
      { slug: 'shiva-silver-idol', deity: 'Shiva', purity: 925, f: 1.2, arch: 4, desc: 'Lord Shiva in meditation with the crescent moon and flowing Ganga. Handcrafted in hallmarked 925 silver by temple artisans.' },
      { slug: 'durga-silver-idol', deity: 'Durga', purity: 925, f: 1.25, arch: 1, desc: 'Maa Durga astride her lion with all weapons raised. Handcrafted by temple artisans in hallmarked 925 silver.' },
      { slug: 'hanuman-silver-idol', deity: 'Hanuman', purity: 925, f: 1, arch: 2, desc: 'Hanuman in devotion, hands folded in prayer. Handcrafted by temple artisans in hallmarked 925 silver.' },
      { slug: 'balaji-silver-idol', deity: 'Balaji', purity: 999, f: 1.3, arch: 3, desc: 'Lord Balaji (Venkateswara) standing tall with the traditional tilak and crown, in hallmarked pure silver by temple artisans.' },
    ]

    for (let i = 0; i < idolDefs.length; i++) {
      const idol = idolDefs[i]!
      const name = `${idol.deity} Silver Idol`
      const [existing] = await db.select().from(products).where(eq(products.slug, idol.slug)).limit(1)
      if (existing) {
        prodIds.set(idol.slug, existing.id)
        continue
      }
      const [p] = await db
        .insert(products)
        .values({
          slug: idol.slug,
          name,
          categoryId: catIds.get('silver-god-idols')!,
          description: idol.desc,
          material: `${idol.purity} ${idol.purity === 999 ? 'pure' : 'sterling'} silver, hallmarked`,
          purity: idol.purity,
          status: 'active',
          sortOrder: 20 + i,
          attributes: {
            material: [idol.purity === 999 ? 'Pure Silver 999' : 'Sterling Silver 925'],
            colour: ['Silver'],
            style: ['Temple'],
          },
        })
        .returning({ id: products.id })
      prodIds.set(idol.slug, p!.id)

      // 4" variant first, then 2", then 6"
      const variantHeights = [4, 2, 6] as const
      await db.insert(productVariants).values(
        variantHeights.map((h, idx) => {
          const price = h === 2 && idol.f === 1 ? IDOL_SIZES[2].price : endNine(IDOL_SIZES[h].price * idol.f)
          return {
            productId: p!.id,
            label: `${h} inch`,
            pricePaise: toPaise(price),
            compareAtPaise: null,
            weightG: Math.round(IDOL_SIZES[h].g * idol.f),
            heightIn: h,
            sortOrder: idx,
          }
        }),
      )

      const m1 = await ensureMedia(db, storage, `idols/arch-${idol.arch}.jpg`, name)
      const m2 = await ensureMedia(db, storage, `idols/arch-${idol.arch}-detail.jpg`, `${name} detail`)
      await db.insert(productMedia).values([
        { productId: p!.id, mediaId: m1, alt: name, role: 'studio', sortOrder: 0 },
        { productId: p!.id, mediaId: m2, alt: `${name} detail`, role: 'detail', sortOrder: 1 },
      ])
      console.log(`Created idol: ${idol.slug}`)
    }

    // 4. Filter definitions
    const filterDefs = [
      { key: 'material', title: 'Material', options: ['18K Gold Plated', 'Pure Silver 999', 'Sterling Silver 925', 'Anti-Tarnish'], sortOrder: 0 },
      { key: 'colour', title: 'Colour', options: ['Yellow Gold', 'Rose Gold', 'Silver'], sortOrder: 1 },
      { key: 'style', title: 'Style', options: ['Everyday', 'Statement', 'Temple', 'Minimal'], sortOrder: 2 },
    ]
    for (const f of filterDefs) {
      await db.insert(filterDefinitions).values(f).onConflictDoNothing({ target: filterDefinitions.key })
    }

    // 5. Collections
    const colDefs = [
      {
        slug: 'best-sellers',
        title: 'Best Sellers',
        description: 'Our most-loved pieces.',
        type: 'manual' as const,
        filterable: true,
        sortOrder: 0,
        productSlugs: ['volta-twist-ring', 'solitaire-halo-ring', 'crescent-moon-necklace', 'serpent-cuff-bracelet', 'ganesha-silver-idol'],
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
        productSlugs: ['volta-twist-ring', 'pearl-drop-necklace', 'infinity-chain-bracelet', 'classic-band-ring'],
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

    for (const c of colDefs) {
      const [existing] = await db.select().from(collections).where(eq(collections.slug, c.slug)).limit(1)
      if (!existing) {
        const [row] = await db
          .insert(collections)
          .values({
            slug: c.slug,
            title: c.title,
            description: c.description,
            type: c.type,
            rule: c.rule ?? { categorySlugs: [], attributes: {}, badge: null, minPrice: null, maxPrice: null },
            filterable: c.filterable,
            status: 'active',
            sortOrder: c.sortOrder,
          })
          .returning({ id: collections.id })
        if (c.productSlugs.length) {
          await db.insert(collectionProducts).values(
            c.productSlugs.map((s, idx) => ({ collectionId: row!.id, productId: prodIds.get(s)!, sortOrder: idx })),
          )
        }
        console.log(`Created collection: ${c.slug}`)
      }
    }

    // 6. Globals & Settings
    const globalSeed: Array<{ key: string; published: unknown }> = [
      {
        key: 'header',
        published: {
          wordmark: 'VOLTA',
          searchPlaceholder: 'Search rings, necklaces, idols...',
          links: [
            { label: 'Home', href: '/' },
            { label: 'Shop', href: '/collections' },
            { label: 'Silver Idols', href: '/collections/silver-god-idols' },
            { label: 'Contact', href: '/contact' },
          ],
        },
      },
      {
        key: 'announcement',
        published: {
          intervalMs: 4500,
          messages: [
            { id: 'a1', text: 'Free shipping across India on all orders', href: '/collections' },
            { id: 'a2', text: '18K gold plated & anti-tarnish everyday jewellery', href: '/collections/rings' },
            { id: 'a3', text: 'Hallmarked pure silver god idols — handcrafted by temple artisans', href: '/collections/silver-god-idols' },
          ],
        },
      },
      {
        key: 'trust',
        published: {
          items: [
            { id: 't1', icon: 'truck', title: 'Free Shipping', text: 'Complimentary insured delivery across India' },
            { id: 't2', icon: 'return', title: '30-Day Returns', text: 'Easy exchanges and returns within 30 days' },
            { id: 't3', icon: 'shield', title: 'Anti-Tarnish', text: 'Skin-friendly 18K gold plating built for daily wear' },
            { id: 't4', icon: 'hallmark', title: 'Hallmarked Silver', text: 'Certified 999 & 925 silver god idols' },
          ],
        },
      },
      {
        key: 'footer',
        published: {
          blurb: '18K gold-plated everyday jewellery and hallmarked pure silver god idols, crafted in India.',
          copyright: '© 2026 Volta. All rights reserved.',
          tagline: 'Crafted with care in India',
          columns: [
            {
              heading: 'Shop',
              links: [
                { label: 'Rings', href: '/collections/rings' },
                { label: 'Necklaces', href: '/collections/necklaces' },
                { label: 'Bracelets', href: '/collections/bracelets' },
                { label: 'Silver Idols', href: '/collections/silver-god-idols' },
              ],
            },
            {
              heading: 'Help',
              links: [
                { label: 'Contact Us', href: '/contact' },
                { label: 'About Volta', href: '/about' },
              ],
            },
          ],
          social: [],
        },
      },
      {
        key: 'settings',
        published: {
          brand: { name: 'VOLTA', tagline: '18K Gold-Plated Jewellery & Pure Silver Idols' },
          contact: { whatsapp: '', email: '', phone: '' },
          commerce: { mode: 'enquiry', enquiryMessage: 'Hi Volta, I would like to enquire about {product} ({price}).' },
          delivery: {
            mode: 'all',
            etaMinDays: 3,
            etaMaxDays: 5,
            pincodes: [],
            shippingText: 'Free insured shipping across India. Estimated delivery in 3–5 working days.',
          },
          seo: { defaultTitle: 'Volta — 18K Gold-Plated Jewellery & Pure Silver Idols', defaultDescription: 'Shop 18K gold-plated rings, necklaces, bracelets and hallmarked pure silver god idols.' },
        },
      },
    ]

    for (const g of globalSeed) {
      await db.insert(globals).values({ key: g.key, published: g.published, draft: null }).onConflictDoNothing({ target: globals.key })
    }

    // 7. Pages
    const ringHero1 = await ensureMedia(db, storage, 'hero/rings-1.jpg', 'Volta Rings')
    const neckHero1 = await ensureMedia(db, storage, 'hero/necklaces-1.jpg', 'Volta Necklaces')
    const idolFeatImg = await ensureMedia(db, storage, 'idols/featured.jpg', 'Ganesha Silver Idol')
    const colHeroImg = await ensureMedia(db, storage, 'categories/necklaces.jpg', 'Volta Collections')

    const homeBlocks = [
      {
        id: 'b-hero',
        type: 'hero_panels',
        visible: true,
        props: {
          panels: [
            { id: 'p1', index: '01', title: 'Rings', href: '/collections/rings', mediaType: 'images', intervalMs: 4000, images: [{ mediaId: ringHero1, alt: '18K Gold-Plated Rings' }], objectPosition: 'center' },
            { id: 'p2', index: '02', title: 'Necklaces', href: '/collections/necklaces', mediaType: 'images', intervalMs: 4000, images: [{ mediaId: neckHero1, alt: '18K Gold-Plated Necklaces' }], objectPosition: 'center' },
          ],
        },
      },
      {
        id: 'b-cats',
        type: 'category_grid',
        visible: true,
        props: { eyebrow: 'Curated Categories', heading: 'Shop by Category' },
      },
      {
        id: 'b-best',
        type: 'product_carousel',
        visible: true,
        props: { title: 'Best Sellers', linkLabel: 'View all', linkHref: '/collections/best-sellers', source: 'collection', collectionSlug: 'best-sellers', limit: 8 },
      },
      { id: 'b-trust', type: 'trust_bar', visible: true, props: {} },
      {
        id: 'b-idols',
        type: 'idols_feature',
        visible: true,
        props: {
          title: 'Sacred Silver Idols',
          moreLabel: 'Explore all idols',
          allHref: '/collections/silver-god-idols',
          featured: { productId: prodIds.get('ganesha-silver-idol'), kicker: '999 Pure Silver', specLine: '4 inch · 85g', wideImage: { mediaId: idolFeatImg, alt: 'Ganesha Silver Idol' } },
          items: [
            { productId: prodIds.get('lakshmi-silver-idol') },
            { productId: prodIds.get('krishna-silver-idol') },
            { productId: prodIds.get('shiva-silver-idol') },
            { productId: prodIds.get('balaji-silver-idol') },
          ],
        },
      },
      {
        id: 'b-showcase',
        type: 'collection_showcase',
        visible: true,
        props: {
          collections: [{ collectionSlug: 'signature', label: 'Signature', heading: 'The Signature Edit', exploreLabel: 'Explore collection', exploreHref: '/collections/signature' }],
        },
      },
      {
        id: 'b-news',
        type: 'newsletter',
        visible: true,
        props: { eyebrow: 'The Jewellery Box', title: 'Join our list', text: 'Receive early access to new collections and private previews.', buttonLabel: 'Subscribe', successMessage: 'Thank you for subscribing.' },
      },
    ]

    const collectionsBlocks = [
      {
        id: 'c-hero',
        type: 'listing_hero',
        visible: true,
        props: {
          title: 'Volta',
          image: { mediaId: colHeroImg, alt: 'Volta Collections' },
          quickLinks: [
            { slug: 'rings', label: 'Rings', desc: '18K gold-plated bands' },
            { slug: 'necklaces', label: 'Necklaces', desc: 'Layered chains & pendants' },
            { slug: 'bracelets', label: 'Bracelets', desc: 'Cuffs & everyday links' },
            { slug: 'silver-god-idols', label: 'Silver Idols', desc: 'Hallmarked pure silver' },
          ],
        },
      },
      { id: 'c-list', type: 'product_listing', visible: true, props: { editorialTiles: [] } },
      {
        id: 'c-story',
        type: 'collection_story',
        visible: true,
        props: { headingSuffix: 'by Volta', fallbackBody: 'Every Volta piece is crafted in small batches with skin-friendly 18K gold plating or hallmarked pure silver.' },
      },
    ]

    const pageSeeds = [
      { slug: 'home', title: 'Volta — Fine Jewellery & Pure Silver Idols', template: 'home' as const, blocks: homeBlocks, publish: true },
      { slug: 'collections', title: 'Collections — Volta', template: 'collection' as const, blocks: collectionsBlocks, publish: true },
      {
        slug: 'about',
        title: 'About Volta',
        template: 'content' as const,
        blocks: [{ id: 'ab-1', type: 'rich_text', visible: true, props: { heading: 'About Volta', body: 'Placeholder: add your brand story here.' } }],
        publish: false,
      },
      {
        slug: 'contact',
        title: 'Contact Us',
        template: 'content' as const,
        blocks: [{ id: 'ct-1', type: 'rich_text', visible: true, props: { heading: 'Contact Volta', body: 'Placeholder: add your contact details and studio address here.' } }],
        publish: false,
      },
    ]

    for (const ps of pageSeeds) {
      const [existing] = await db.select().from(pages).where(eq(pages.slug, ps.slug)).limit(1)
      if (!existing) {
        const [p] = await db
          .insert(pages)
          .values({
            slug: ps.slug,
            title: ps.title,
            template: ps.template,
            seo: { title: ps.title, description: '', imageId: null },
            draftBlocks: ps.blocks as never,
          })
          .returning()
        if (ps.publish) {
          const [ver] = await db
            .insert(pageVersions)
            .values({
              pageId: p!.id,
              number: 1,
              blocks: ps.blocks as never,
              seo: { title: ps.title, description: '', imageId: null },
              title: ps.title,
              note: 'Initial seed',
              createdBy: ownerId ?? null,
            })
            .returning({ id: pageVersions.id })
          await db.update(pages).set({ publishedVersionId: ver!.id }).where(eq(pages.id, p!.id))
        }
        console.log(`Created page: /${ps.slug} (${ps.publish ? 'published' : 'draft'})`)
      }
    }

    console.log('Seed complete.')
  } finally {
    await pool.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
