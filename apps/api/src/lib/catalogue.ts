import { and, asc, eq, inArray } from 'drizzle-orm'
import { toRupees, type CollectionRule } from '@volta/shared'
import type { Executor } from '../db/client'
import {
  categories,
  collectionProducts,
  collections,
  productMedia,
  productVariants,
  products,
  reviews,
} from '../db/schema'
import type { Storage } from './storage'
import { loadMedia, toResolvedImage } from '../modules/media/service'

export type ResolvedImage = ReturnType<typeof toResolvedImage>

export interface ProductSummary {
  id: string
  slug: string
  name: string
  href: string
  category: { slug: string; name: string }
  price: number
  compareAt: number | null
  priceFrom: boolean
  badge: 'new' | null
  rating: { avg: number; count: number } | null
  image: ResolvedImage | null
  images: ResolvedImage[]
  onModelImage: ResolvedImage | null
  attributes: Record<string, string[]>
  inStock: boolean
}

export type ProductRow = typeof products.$inferSelect

export async function buildProductSummaries(db: Executor, storage: Storage, rows: ProductRow[]): Promise<ProductSummary[]> {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const catIds = [...new Set(rows.map((r) => r.categoryId))]

  const [variants, mediaLinks, cats, approvedReviews] = await Promise.all([
    db.select().from(productVariants).where(inArray(productVariants.productId, ids)).orderBy(asc(productVariants.sortOrder)),
    db.select().from(productMedia).where(inArray(productMedia.productId, ids)).orderBy(asc(productMedia.sortOrder)),
    db.select().from(categories).where(inArray(categories.id, catIds)),
    db
      .select({ productId: reviews.productId, rating: reviews.rating })
      .from(reviews)
      .where(and(inArray(reviews.productId, ids), eq(reviews.status, 'approved'))),
  ])

  const mediaMap = await loadMedia(db, mediaLinks.map((m) => m.mediaId))
  const catMap = new Map(cats.map((c) => [c.id, c]))

  return rows.map((p) => {
    const pVars = variants.filter((v) => v.productId === p.id)
    const cheapest = pVars.length
      ? pVars.reduce((min, v) => (v.pricePaise < min.pricePaise ? v : min), pVars[0]!)
      : null
    const price = cheapest ? toRupees(cheapest.pricePaise) : 0
    const compareAt = cheapest?.compareAtPaise != null ? toRupees(cheapest.compareAtPaise) : null
    const priceFrom = pVars.length > 1 && new Set(pVars.map((v) => v.pricePaise)).size > 1
    const inStock = pVars.length === 0 ? true : pVars.some((v) => v.stockQty === null || v.stockQty > 0)

    const pMedia = mediaLinks.filter((m) => m.productId === p.id)
    const resolvedImages = pMedia
      .map((m) => {
        const row = mediaMap.get(m.mediaId)
        return row ? toResolvedImage(storage, row, m.alt || p.name) : null
      })
      .filter((x): x is ResolvedImage => x !== null)

    const onModelLink = pMedia.find((m) => m.role === 'on_model')
    const onModelRow = onModelLink ? mediaMap.get(onModelLink.mediaId) : undefined
    const onModelImage = onModelRow ? toResolvedImage(storage, onModelRow, onModelLink?.alt || p.name) : null

    const pRevs = approvedReviews.filter((r) => r.productId === p.id)
    const rating = pRevs.length
      ? { avg: Math.round((pRevs.reduce((s, r) => s + r.rating, 0) / pRevs.length) * 10) / 10, count: pRevs.length }
      : null

    const cat = catMap.get(p.categoryId)
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      href: `/product/${p.slug}`,
      category: { slug: cat?.slug ?? '', name: cat?.name ?? '' },
      price,
      compareAt,
      priceFrom,
      badge: p.badge ?? null,
      rating,
      image: resolvedImages[0] ?? null,
      images: resolvedImages,
      onModelImage,
      attributes: p.attributes,
      inStock,
    }
  })
}

export async function getActiveProductsForCollection(
  db: Executor,
  col: typeof collections.$inferSelect,
): Promise<ProductRow[]> {
  if (col.type === 'manual') {
    const links = await db
      .select()
      .from(collectionProducts)
      .where(eq(collectionProducts.collectionId, col.id))
      .orderBy(asc(collectionProducts.sortOrder))
    if (!links.length) return []
    const rows = await db
      .select()
      .from(products)
      .where(and(inArray(products.id, links.map((l) => l.productId)), eq(products.status, 'active')))
    const byId = new Map(rows.map((r) => [r.id, r]))
    return links.map((l) => byId.get(l.productId)).filter((r): r is ProductRow => !!r)
  }

  // Smart collection
  const rule = col.rule as CollectionRule
  const allActive = await db.select().from(products).where(eq(products.status, 'active')).orderBy(asc(products.sortOrder))
  const cats = await db.select().from(categories)
  const catSlugById = new Map(cats.map((c) => [c.id, c.slug]))
  const vars = allActive.length
    ? await db.select().from(productVariants).where(inArray(productVariants.productId, allActive.map((p) => p.id)))
    : []

  return allActive.filter((p) => {
    if (rule.categorySlugs?.length) {
      const slug = catSlugById.get(p.categoryId) ?? ''
      if (!rule.categorySlugs.includes(slug)) return false
    }
    if (rule.badge && p.badge !== rule.badge) return false
    if (rule.attributes) {
      for (const [k, vals] of Object.entries(rule.attributes)) {
        if (!vals?.length) continue
        const pVals = p.attributes[k] ?? []
        if (!vals.some((v) => pVals.includes(v))) return false
      }
    }
    if (rule.minPrice != null || rule.maxPrice != null) {
      const pVars = vars.filter((v) => v.productId === p.id)
      const minP = pVars.length ? toRupees(Math.min(...pVars.map((v) => v.pricePaise))) : 0
      if (rule.minPrice != null && minP < rule.minPrice) return false
      if (rule.maxPrice != null && minP > rule.maxPrice) return false
    }
    return true
  })
}
