import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import type { Block } from '@volta/shared'
import type { Executor } from '../db/client'
import { categories, products, reviews } from '../db/schema'
import { collectMediaIds, loadMedia, resolveImageRefs, toResolvedImage } from '../modules/media/service'
import { buildProductSummaries, queryProducts, type ProductQuery, type ProductRow, type ProductSummary } from './catalogue'
import type { Storage } from './storage'

type Props = Record<string, unknown>
interface Ctx { db: Executor; storage: Storage }

const text = (v: unknown) => (typeof v === 'string' ? v : '')
const list = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const SHOWCASE_PER_TAB = 12
const limitOf = (v: unknown, fallback: number) => (typeof v === 'number' && v > 0 ? Math.min(v, 48) : fallback)

async function summariesFor({ db, storage }: Ctx, rows: ProductRow[]): Promise<ProductSummary[]> {
  return buildProductSummaries(db, storage, rows)
}

async function activeProductsByIds(db: Executor, ids: string[]): Promise<ProductRow[]> {
  if (ids.length === 0) return []
  const rows = await db.select().from(products).where(and(inArray(products.id, ids), eq(products.status, 'active')))
  const byId = new Map(rows.map((r) => [r.id, r]))
  return ids.map((id) => byId.get(id)).filter((r): r is ProductRow => !!r) // keep the editor's order
}

/** The first `limit` active products of a collection, a category, or the ones the owner starred. */
const firstOf = async (db: Executor, limit: number, query: Partial<ProductQuery>) => (await queryProducts(db, { ...query, limit, offset: 0 })).rows

/** Server-side data a block needs beyond its own props (live products, reviews, ...). */
const dataResolvers: Record<string, (ctx: Ctx, props: Props) => Promise<unknown>> = {
  /** Cards for the owner's Featured categories, in their order. A category with no picture of its own shows its first product. */
  async category_grid({ db, storage }, props) {
    if (props.source !== 'featured') return undefined
    const rows = await db.select().from(categories).where(and(eq(categories.featured, true), eq(categories.status, 'active'))).orderBy(asc(categories.sortOrder), asc(categories.name)).limit(12)
    const own = await loadMedia(db, rows.map((r) => r.imageId))
    const cards = await Promise.all(
      rows.map(async (c) => {
        const m = c.imageId ? own.get(c.imageId) : undefined
        const image = m ? toResolvedImage(storage, m, c.name) : (await summariesFor({ db, storage }, await firstOf(db, 1, { categories: [c.slug] })))[0]?.image ?? null
        return image ? { label: c.name, link: `/collections/${c.slug}`, image } : null
      }),
    )
    return { items: cards.filter((x) => x !== null) }
  },

  async product_carousel(ctx, props) {
    const { db } = ctx
    const source = text(props.sourceType)
    const limit = limitOf(props.limit, 12)
    const rows =
      source === 'manual' ? (await activeProductsByIds(db, list<string>(props.productIds))).slice(0, limit)
      : source === 'category' ? await firstOf(db, limit, { categories: [text(props.categorySlug)] })
      : source === 'featured' ? await firstOf(db, limit, { featured: true })
      : await firstOf(db, limit, { collections: [text(props.collectionSlug)] })
    return { products: await summariesFor(ctx, rows) }
  },

  async idols_feature(ctx, props) {
    const items = list<Props>(props.items)
    const ids = [text(props.featuredProductId), ...items.map((i) => text(i.productId))].filter(Boolean)
    const byId = new Map((await summariesFor(ctx, await activeProductsByIds(ctx.db, [...new Set(ids)]))).map((s) => [s.id, s]))
    return {
      featured: byId.get(text(props.featuredProductId)) ?? null,
      items: items.map((i) => byId.get(text(i.productId)) ?? null),
    }
  },

  async collection_showcase(ctx, props) {
    const out = []
    for (const c of list<Props>(props.collections)) {
      const tabSlugs = list<string>(c.tabCategorySlugs)
      const cats = tabSlugs.length ? await ctx.db.select({ slug: categories.slug, name: categories.name }).from(categories).where(inArray(categories.slug, tabSlugs)) : []
      const nameBySlug = new Map(cats.map((x) => [x.slug, x.name]))
      // A page of the collection, plus a page per tab so each tab has something to show without sending the whole collection.
      const collectionSlug = text(c.collectionSlug)
      const pages = await Promise.all([firstOf(ctx.db, SHOWCASE_PER_TAB, { collections: [collectionSlug] }), ...tabSlugs.map((s) => firstOf(ctx.db, SHOWCASE_PER_TAB, { collections: [collectionSlug], categories: [s] }))])
      const rows = [...new Map(pages.flat().map((r) => [r.id, r])).values()]
      out.push({
        products: await summariesFor(ctx, rows),
        tabs: tabSlugs.filter((s) => nameBySlug.has(s)).map((s) => ({ slug: s, label: nameBySlug.get(s)! })),
      })
    }
    return { collections: out }
  },

  async reviews({ db }, props) {
    const rows = await db
      .select({ id: reviews.id, author: reviews.author, city: reviews.city, rating: reviews.rating, body: reviews.body })
      .from(reviews)
      .where(and(eq(reviews.status, 'approved'), eq(reviews.featured, true)))
      .orderBy(desc(reviews.createdAt))
      .limit(limitOf(props.limit, 6))
    return { reviews: rows }
  },
}

/** Turns stored blocks into what the storefront renders: images resolved, live data attached, hidden blocks dropped. */
export async function resolveBlocks(db: Executor, storage: Storage, blocks: Block[], opts: { includeInvisible?: boolean } = {}) {
  const shown = opts.includeInvisible ? blocks : blocks.filter((b) => b.visible)
  const media = await loadMedia(db, collectMediaIds(shown.map((b) => b.props)))
  const ctx = { db, storage }

  return Promise.all(
    shown.map(async (b) => {
      const resolver = dataResolvers[b.type]
      const data = resolver ? await resolver(ctx, b.props) : undefined
      return {
        id: b.id,
        type: b.type,
        ...(opts.includeInvisible ? { visible: b.visible } : {}),
        props: resolveImageRefs(b.props, media, storage),
        ...(data !== undefined ? { data } : {}),
      }
    }),
  )
}
