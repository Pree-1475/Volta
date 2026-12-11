import { desc, eq } from 'drizzle-orm'
import type { Executor } from '../../db/client'
import { subscribers } from '../../db/schema'
import { notFound } from '../../lib/http'

export async function listSubscribers(db: Executor) {
  return db.select().from(subscribers).orderBy(desc(subscribers.createdAt))
}

export async function deleteSubscriber(db: Executor, id: string) {
  const [existing] = await db.select().from(subscribers).where(eq(subscribers.id, id)).limit(1)
  if (!existing) throw notFound('Subscriber')
  await db.delete(subscribers).where(eq(subscribers.id, id))
}
