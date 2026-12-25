import { and, asc, between, desc, eq, ilike, inArray, ne, notInArray, or, sql, type SQL } from 'drizzle-orm'
import { pincodeInput, publicContact, siteSettings, subscribeInput, toRupees } from '@volta/shared'
import type { Executor } from '../../db/client'
import {
  categories,
  categoryGroups,
  collections,
  filterDefinitions,
  globals,
  pageVersions,
  pages,
  productMedia,
  productVariants,
  products,
  redirects,
  reviews,
  subscribers,
} from '../../db/schema'
import { buildProductSummaries, cheapest, queryProducts, type ProductQuery } from '../../lib/catalogue'
import { resolveBlocks } from '../../lib/resolve-blocks'
import { notFound } from '../../lib/http'
import type { Storage } from '../../lib/storage'
import { verifyPreviewToken } from '../../lib/tokens'
import { loadMedia, toResolvedImage } from '../media/service'

/** How many pieces are on sale in each category. A category with none is left out of every menu. */
async function liveCounts(db: Executor) {
  const rows = await db.select({ id: products.categoryId, n: sql<number>`count(*)::int` }).from(products).where(eq(products.status, 'active')).groupBy(products.categoryId)
  return new Map(rows.map((r) => [r.id, r.n]))
}

export async function getSiteBootstrap(db: Executor, storage: Storage) {
  const [globalRows, activeCats, redirRows, groupRows, counts] = await Promise.all([
    db.select().from(globals),
    db.select().from(categories).where(eq(categories.status, 'active')).orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select().from(redirects).orderBy(asc(redirects.fromPath)),
    db.select().from(categoryGroups).orderBy(asc(categoryGroups.sortOrder), asc(categoryGroups.name)),
    liveCounts(db),
  ])
  const live = activeCats.filter((c) => (counts.get(c.id) ?? 0) > 0)
  const entry = (c: (typeof live)[number]) => ({ slug: c.slug, name: c.name, href: `/collections/${c.slug}`, count: counts.get(c.id)! })
  const shelves = groupRows
    .map((g) => ({ slug: g.slug, name: g.name, categories: live.filter((c) => c.groupId === g.id).sort((a, b) => a.groupOrder - b.groupOrder || a.name.localeCompare(b.name)).map(entry) }))
  const filed = new Set(groupRows.map((g) => g.id))
  const loose = live.filter((c) => !c.groupId || !filed.has(c.groupId)).sort((a, b) => counts.get(b.id)! - counts.get(a.id)! || a.name.localeCompare(b.name)).map(entry)
  const menuGroups = [...shelves, ...(loose.length ? [{ slug: 'more', name: groupRows.length ? 'More' : 'All categories', categories: loose }] : [])].filter((g) => g.categories.length)

  const gMap = new Map(globalRows.map((r) => [r.key, r.published]))
  const settings = siteSettings.parse(gMap.get('settings') ?? {})
  const catMedia = await loadMedia(db, activeCats.map((c) => c.imageId))

  return {
    settings: {
      brand: settings.brand,
      contact: publicContact(settings.contact),
      commerce: { mode: settings.commerce.mode, enquiryMessage: settings.commerce.enquiryMessage },
      payments: {
        enabled: Boolean(settings.payments.enableQrCheckout && settings.payments.upiId),
        payeeName: settings.payments.upiPayeeName || settings.brand.name,
      },
      delivery: {
        etaMinDays: settings.delivery.etaMinDays,
        etaMaxDays: settings.delivery.etaMaxDays,
        shippingText: settings.delivery.shippingText,
      },
      labels: settings.labels,
      seo: settings.seo,
    },
    header: gMap.get('header') ?? null,
    announcement: gMap.get('announcement') ?? null,
    trust: gMap.get('trust') ?? null,
    footer: gMap.get('footer') ?? null,
    categories: activeCats.map((c) => {
      const m = c.imageId ? catMedia.get(c.imageId) : undefined
      return {
        slug: c.slug,
        name: c.name,
        href: `/collections/${c.slug}`,
        count: counts.get(c.id) ?? 0,
        image: m ? toResolvedImage(storage, m, c.name) : null,
      }
    }),
    categoryGroups: menuGroups,
    redirects: redirRows.map((r) => ({ from: r.fromPath, to: r.toPath, status: r.statusCode })),
  }
}

export async function getPublicPage(db: Executor, storage: Storage, slug: string, previewToken?: string, secret?: string) {
  const [page] = await db.select().from(pages).where(eq(pages.slug, slug)).limit(1)
  if (!page) throw notFound('Page')

  let blocks = page.draftBlocks
  let title = page.title
  let seo = page.seo

  if (previewToken && secret) {
    const pageId = verifyPreviewToken(previewToken, secret)
    if (pageId !== page.id) throw notFound('Page')
  } else {
    if (!page.publishedVersionId) throw notFound('Page')
    const [ver] = await db.select().from(pageVersions).where(eq(pageVersions.id, page.publishedVersionId)).limit(1)
    if (!ver) throw notFound('Page')
    blocks = ver.blocks
    title = ver.title
    seo = ver.seo
  }

  const seoMedia = seo.imageId ? await loadMedia(db, [seo.imageId]) : new Map()
  const seoImgRow = seo.imageId ? seoMedia.get(seo.imageId) : undefined

  return {
    page: {
      slug: page.slug,
      title,
      template: page.template,
      seo: {
        title: seo.title || title,
        description: seo.description || '',
        image: seoImgRow ? toResolvedImage(storage, seoImgRow, title) : null,
      },
    },
    blocks: await resolveBlocks(db, storage, blocks),
  }
}

export async function listPublicProducts(db: Executor, storage: Storage, query: ProductQuery) {
  const { rows, total } = await queryProducts(db, query)
  return { items: await buildProductSummaries(db, storage, rows), total }
}

export async function getPublicProduct(db: Executor, storage: Storage, slug: string) {
  const [p] = await db.select().from(products).where(and(eq(products.slug, slug), eq(products.status, 'active'))).limit(1)
  if (!p) throw notFound('Product')

  const [summary] = await buildProductSummaries(db, storage, [p])
  const [variants, catRows] = await Promise.all([
    db.select().from(productVariants).where(eq(productVariants.productId, p.id)).orderBy(asc(productVariants.sortOrder)),
    db.select().from(categories).where(eq(categories.id, p.categoryId)).limit(1),
  ])
  const cat = catRows[0]

  return {
    ...summary!,
    description: p.description,
    material: p.material,
    purity: p.purity,
    variants: variants.map((v) => ({
      id: v.id,
      label: v.label,
      sku: v.sku,
      price: toRupees(v.pricePaise),
      compareAt: v.compareAtPaise != null ? toRupees(v.compareAtPaise) : null,
      weightG: v.weightG,
      heightIn: v.heightIn,
      inStock: v.stockQty === null || v.stockQty > 0,
    })),
    optionGroups: cat?.optionGroups ?? [],
    careText: cat?.careText ?? '',
    certificateText: cat?.certificateText ?? '',
    seo: { title: p.seoTitle || p.name, description: p.seoDescription || p.description.slice(0, 160) },
  }
}

/**
 * "Complete the look" (other categories) and "You may also like" (same category), both near this product's price:
 * within half to double at first, then anything, so a thin category still fills the row.
 */
export async function getRelatedProducts(db: Executor, storage: Storage, slug: string) {
  const [p] = await db.select().from(products).where(and(eq(products.slug, slug), eq(products.status, 'active'))).limit(1)
  if (!p) throw notFound('Product')
  const [{ mine }] = await db.select({ mine: cheapest }).from(products).where(eq(products.id, p.id))
  const others = and(eq(products.status, 'active'), ne(products.id, p.id))
  const nearest = [asc(sql`abs(${cheapest} - ${mine})`), desc(products.featured), asc(products.id)]

  const pick = async (where: SQL | undefined, taken: string[] = []) => {
    const want = 4 - taken.length
    const base = and(others, where, taken.length ? notInArray(products.id, taken) : undefined)
    const inBand = await db.select().from(products).where(and(base, between(cheapest, Math.round(mine * 0.5), Math.round(mine * 2)))).orderBy(...nearest).limit(want)
    if (inBand.length >= want) return inBand
    const rest = await db.select().from(products).where(and(base, notInArray(products.id, [...taken, ...inBand.map((r) => r.id)]))).orderBy(...nearest).limit(want - inBand.length)
    return [...inBand, ...rest]
  }

  const look = await pick(ne(products.categoryId, p.categoryId))
  let like = await pick(eq(products.categoryId, p.categoryId))
  if (like.length < 4) like = [...like, ...(await pick(undefined, like.map((r) => r.id)))] // a thin category still fills the row
  const [lookWith, youMayLike] = await Promise.all([buildProductSummaries(db, storage, look), buildProductSummaries(db, storage, like)])
  return { lookWith, youMayLike }
}

export async function listPublicCollections(db: Executor, storage: Storage) {
  const rows = await db.select().from(collections).where(eq(collections.status, 'active')).orderBy(asc(collections.sortOrder))
  const mediaMap = await loadMedia(db, rows.map((r) => r.heroMediaId))
  return rows.map((c) => {
    const m = c.heroMediaId ? mediaMap.get(c.heroMediaId) : undefined
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      hero: m ? toResolvedImage(storage, m, c.title) : null,
      filterable: c.filterable,
    }
  })
}

export async function getPublicCollection(db: Executor, storage: Storage, slug: string) {
  const [col] = await db.select().from(collections).where(and(eq(collections.slug, slug), eq(collections.status, 'active'))).limit(1)
  if (!col) throw notFound('Collection')
  const mediaMap = await loadMedia(db, [col.heroMediaId])
  const m = col.heroMediaId ? mediaMap.get(col.heroMediaId) : undefined
  const { rows: prodRows } = await queryProducts(db, { collections: [col.slug], limit: 200, offset: 0 })
  return {
    collection: {
      slug: col.slug,
      title: col.title,
      description: col.description,
      hero: m ? toResolvedImage(storage, m, col.title) : null,
      seo: { title: col.seoTitle || col.title, description: col.seoDescription || col.description },
    },
    products: await buildProductSummaries(db, storage, prodRows),
  }
}

export async function listPublicCategories(db: Executor, storage: Storage) {
  const rows = await db.select().from(categories).where(eq(categories.status, 'active')).orderBy(asc(categories.sortOrder))
  const mediaMap = await loadMedia(db, rows.map((r) => r.imageId))
  return rows.map((c) => {
    const m = c.imageId ? mediaMap.get(c.imageId) : undefined
    return {
      slug: c.slug,
      name: c.name,
      description: c.description,
      href: `/collections/${c.slug}`,
      featured: c.featured,
      image: m ? toResolvedImage(storage, m, c.name) : null,
    }
  })
}

export async function getPublicFilters(db: Executor) {
  const [defs, allActiveCats, filterableCols, counts] = await Promise.all([
    db.select().from(filterDefinitions).orderBy(asc(filterDefinitions.sortOrder)),
    db.select().from(categories).where(eq(categories.status, 'active')).orderBy(asc(categories.sortOrder)),
    db.select().from(collections).where(and(eq(collections.status, 'active'), eq(collections.filterable, true))).orderBy(asc(collections.sortOrder)),
    liveCounts(db),
  ])
  const activeCats = allActiveCats.filter((c) => (counts.get(c.id) ?? 0) > 0)

  const groups = [
    { key: 'category', title: 'Jewellery', options: activeCats.map((c) => c.name) },
    ...(filterableCols.length ? [{ key: 'collection', title: 'Collection', options: filterableCols.map((c) => c.title) }] : []),
    ...defs.map((d) => ({ key: d.key, title: d.title, options: d.options })),
  ]
  return { groups }
}

export async function listPublicReviews(db: Executor, productSlug?: string) {
  let productId: string | undefined
  if (productSlug) {
    const [p] = await db.select({ id: products.id }).from(products).where(eq(products.slug, productSlug)).limit(1)
    if (!p) return []
    productId = p.id
  }
  return db
    .select({ id: reviews.id, author: reviews.author, city: reviews.city, rating: reviews.rating, body: reviews.body, createdAt: reviews.createdAt })
    .from(reviews)
    .where(productId ? and(eq(reviews.status, 'approved'), eq(reviews.productId, productId)) : eq(reviews.status, 'approved'))
    .orderBy(desc(reviews.featured), desc(reviews.createdAt))
}

export async function subscribeEmail(db: Executor, body: unknown) {
  const { email } = subscribeInput.parse(body)
  await db.insert(subscribers).values({ email }).onConflictDoNothing({ target: subscribers.email })
  return { ok: true }
}

export async function checkPincode(db: Executor, body: unknown) {
  const { pincode } = pincodeInput.parse(body)
  const [row] = await db.select().from(globals).where(eq(globals.key, 'settings')).limit(1)
  const settings = siteSettings.parse(row?.published ?? {})
  const { mode, pincodes, etaMinDays, etaMaxDays } = settings.delivery

  const serviceable = mode === 'all' ? true : pincodes.includes(pincode)
  const sum = [...pincode].reduce((acc, ch) => acc + Number(ch), 0)
  const days = etaMinDays + (sum % Math.max(1, etaMaxDays - etaMinDays + 1))

  const date = new Date()
  let added = 0
  while (added < days) {
    date.setDate(date.getDate() + 1)
    if (date.getDay() !== 0) added++
  }

  return {
    serviceable,
    etaMinDays,
    etaMaxDays,
    estimatedDate: date.toISOString().slice(0, 10),
  }
}
