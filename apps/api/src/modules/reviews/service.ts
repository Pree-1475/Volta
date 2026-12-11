import { desc, eq } from 'drizzle-orm'
import type { Executor } from '../../db/client'
import { reviews } from '../../db/schema'
import { notFound } from '../../lib/http'

type Status = 'pending' | 'approved' | 'rejected'

export async function listReviews(db: Executor, status?: Status) {
  return db.select().from(reviews).where(status ? eq(reviews.status, status) : undefined).orderBy(desc(reviews.createdAt))
}

async function mustExist(db: Executor, id: string) {
  const [row] = await db.select().from(reviews).where(eq(reviews.id, id)).limit(1)
  if (!row) throw notFound('Review')
  return row
}

/** Show (approved) or hide (rejected) a review. The text itself is never editable. */
export async function setReviewStatus(db: Executor, id: string, status: 'approved' | 'rejected') {
  await mustExist(db, id)
  const [row] = await db.update(reviews).set({ status }).where(eq(reviews.id, id)).returning()
  return row!
}

export async function setReviewFeatured(db: Executor, id: string, featured: boolean) {
  await mustExist(db, id)
  const [row] = await db.update(reviews).set({ featured }).where(eq(reviews.id, id)).returning()
  return row!
}

export async function deleteReview(db: Executor, id: string) {
  await mustExist(db, id)
  await db.delete(reviews).where(eq(reviews.id, id))
}
