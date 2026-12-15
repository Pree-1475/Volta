import { asc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { collectionInput } from '@volta/shared'
import type { Executor } from '../../db/client'
type CollectionInput = z.infer<typeof collectionInput>
import { collectionProducts, collections } from '../../db/schema'
import { notFound, rethrowUnique } from '../../lib/http'

export async function listCollections(db: Executor) {
  return db.select().from(collections).orderBy(asc(collections.sortOrder), asc(collections.title))
}

export async function getCollection(db: Executor, id: string) {
  const [row] = await db.select().from(collections).where(eq(collections.id, id)).limit(1)
  if (!row) throw notFound('Collection')
  const items = await db
    .select({ productId: collectionProducts.productId })
    .from(collectionProducts)
    .where(eq(collectionProducts.collectionId, id))
    .orderBy(asc(collectionProducts.sortOrder))
  return { ...row, productIds: items.map((i) => i.productId) }
}

async function syncProducts(tx: Executor, collectionId: string, productIds: string[]) {
  await tx.delete(collectionProducts).where(eq(collectionProducts.collectionId, collectionId))
  // The same product twice would break the primary key, and a collection can hold thousands: insert in batches.
  const unique = [...new Set(productIds)]
  for (let from = 0; from < unique.length; from += 100) {
    await tx.insert(collectionProducts).values(unique.slice(from, from + 100).map((productId, i) => ({ collectionId, productId, sortOrder: from + i })))
  }
}

export async function createCollection(db: Executor, input: CollectionInput) {
  try {
    const id = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(collections)
        .values({
          slug: input.slug,
          title: input.title,
          description: input.description,
          heroMediaId: input.heroMediaId,
          type: input.type,
          rule: input.rule,
          filterable: input.filterable,
          status: input.status,
          sortOrder: input.sortOrder,
          seoTitle: input.seoTitle,
          seoDescription: input.seoDescription,
        })
        .returning({ id: collections.id })
      if (input.type === 'manual') await syncProducts(tx, row!.id, input.productIds)
      return row!.id
    })
    return getCollection(db, id)
  } catch (e) {
    rethrowUnique(e, 'slug', 'A collection with this slug already exists')
  }
}

export async function updateCollection(db: Executor, id: string, input: CollectionInput) {
  await getCollection(db, id)
  try {
    await db.transaction(async (tx) => {
      await tx
        .update(collections)
        .set({
          slug: input.slug,
          title: input.title,
          description: input.description,
          heroMediaId: input.heroMediaId,
          type: input.type,
          rule: input.rule,
          filterable: input.filterable,
          status: input.status,
          sortOrder: input.sortOrder,
          seoTitle: input.seoTitle,
          seoDescription: input.seoDescription,
          updatedAt: new Date(),
        })
        .where(eq(collections.id, id))
      if (input.type === 'manual') await syncProducts(tx, id, input.productIds)
    })
    return getCollection(db, id)
  } catch (e) {
    rethrowUnique(e, 'slug', 'A collection with this slug already exists')
  }
}

export async function deleteCollection(db: Executor, id: string) {
  await getCollection(db, id)
  await db.delete(collections).where(eq(collections.id, id))
}
