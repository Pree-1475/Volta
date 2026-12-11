import { desc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { reviewInput } from '@volta/shared'
type ReviewInput = z.infer<typeof reviewInput>
import type { Executor } from '../../db/client'
import { reviews } from '../../db/schema'
import { notFound, rethrowUnique } from '../../lib/http'

export async function listReviews(db: Executor, status?: 'pending' | 'approved' | 'rejected') {
  return db
    .select()
    .from(reviews)
    .where(status ? eq(reviews.status, status) : undefined)
    .orderBy(desc(reviews.createdAt))
}

export async function getReview(db: Executor, id: string) {
  const [row] = await db.select().from(reviews).where(eq(reviews.id, id)).limit(1)
  if (!row) throw notFound('Review')
  return row
}

export async function createReview(db: Executor, input: ReviewInput) {
  try {
    const [row] = await db
      .insert(reviews)
      .values({
        productId: input.productId,
        author: input.author,
        city: input.city,
        rating: input.rating,
        body: input.body,
        status: input.status,
        featured: input.featured,
        source: input.source,
      })
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'body', 'Duplicate review for this product and author')
  }
}

export async function updateReview(db: Executor, id: string, input: ReviewInput) {
  await getReview(db, id)
  try {
    const [row] = await db
      .update(reviews)
      .set({
        productId: input.productId,
        author: input.author,
        city: input.city,
        rating: input.rating,
        body: input.body,
        status: input.status,
        featured: input.featured,
        source: input.source,
      })
      .where(eq(reviews.id, id))
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'body', 'Duplicate review for this product and author')
  }
}

export async function setReviewStatus(db: Executor, id: string, status: 'approved' | 'rejected') {
  await getReview(db, id)
  const [row] = await db.update(reviews).set({ status }).where(eq(reviews.id, id)).returning()
  return row!
}

export async function deleteReview(db: Executor, id: string) {
  await getReview(db, id)
  await db.delete(reviews).where(eq(reviews.id, id))
}
