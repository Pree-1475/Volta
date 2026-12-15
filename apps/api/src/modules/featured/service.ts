import { asc, count, eq, inArray } from 'drizzle-orm'
import type { Executor } from '../../db/client'
import { categories, products } from '../../db/schema'
import { badRequest } from '../../lib/http'
import { listProducts } from '../products/service'

export const MAX_FEATURED_PRODUCTS = 100
export const MAX_FEATURED_CATEGORIES = 12

/** What the owner has picked to show first, in the order it will appear. */
export async function getFeatured(db: Executor) {
  const [ranked, [{ total }]] = await Promise.all([
    db.select({ id: products.id }).from(products).where(eq(products.featured, true)).orderBy(asc(products.sortOrder), asc(products.name)).limit(MAX_FEATURED_PRODUCTS),
    db.select({ total: count() }).from(products).where(eq(products.featured, true)),
  ])
  const ids = ranked.map((r) => r.id)
  const { items } = ids.length ? await listProducts(db, { ids, limit: MAX_FEATURED_PRODUCTS, offset: 0 }) : { items: [] }
  const byId = new Map(items.map((p) => [p.id, p]))
  const featuredCategories = await db.select().from(categories).where(eq(categories.featured, true)).orderBy(asc(categories.sortOrder), asc(categories.name))
  return {
    products: ids.map((id) => byId.get(id)!).map((p) => ({ id: p.id, name: p.name, price: p.price, status: p.status, category: p.category?.name ?? null })),
    totalProducts: Number(total),
    categories: featuredCategories.map((c) => ({ id: c.id, name: c.name, status: c.status })),
  }
}

/** Replaces both lists. Position in the list becomes the display order; anything not listed is no longer featured. */
export async function setFeatured(db: Executor, input: { productIds: string[]; categoryIds: string[] }) {
  const productIds = [...new Set(input.productIds)]
  const categoryIds = [...new Set(input.categoryIds)]
  const [foundProducts, foundCategories] = await Promise.all([
    productIds.length ? db.select({ id: products.id }).from(products).where(inArray(products.id, productIds)) : [],
    categoryIds.length ? db.select({ id: categories.id }).from(categories).where(inArray(categories.id, categoryIds)) : [],
  ])
  if (foundProducts.length !== productIds.length || foundCategories.length !== categoryIds.length) throw badRequest('Some of the chosen items no longer exist')

  await db.transaction(async (tx) => {
    await tx.update(products).set({ featured: false }).where(eq(products.featured, true))
    await tx.update(categories).set({ featured: false }).where(eq(categories.featured, true))
    // One statement per item keeps each statement small; the list is capped at a few dozen.
    for (const [i, id] of productIds.entries()) await tx.update(products).set({ featured: true, sortOrder: i, updatedAt: new Date() }).where(eq(products.id, id))
    for (const [i, id] of categoryIds.entries()) await tx.update(categories).set({ featured: true, sortOrder: i, updatedAt: new Date() }).where(eq(categories.id, id))
  })
}
