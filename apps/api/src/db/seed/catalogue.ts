import { eq } from 'drizzle-orm'
import { toPaise } from '@volta/shared'
import type { Executor } from '../client'
import { categories, collectionProducts, collections, filterDefinitions, productMedia, productVariants, products } from '../schema'
import type { Storage } from '../../lib/storage'
import { catDefs, colDefs, endNine, filterDefs, IDOL_SIZES, idolDefs, jewelItems } from './data'
import { ensureMedia } from './media'

/** Creates categories, the 19 real products, filters and collections. Safe to run again: existing rows are kept. */
export async function seedCatalogue(db: Executor, storage: Storage) {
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
        attributes: { material: ['18K Gold Plated', 'Anti-Tarnish'], colour: ['Yellow Gold', 'Rose Gold'], style: [item.style] },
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

  for (const f of filterDefs) {
    await db.insert(filterDefinitions).values(f).onConflictDoNothing({ target: filterDefinitions.key })
  }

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
  return { catIds, prodIds }
}
