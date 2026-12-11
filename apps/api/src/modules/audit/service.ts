import { and, count, desc, eq, type SQL } from 'drizzle-orm'
import type { Executor } from '../../db/client'
import { auditLog } from '../../db/schema'

export async function listAudit(
  db: Executor,
  opts: { entity?: string; action?: string; limit: number; offset: number },
) {
  const conds: SQL[] = []
  if (opts.entity) conds.push(eq(auditLog.entity, opts.entity))
  if (opts.action) conds.push(eq(auditLog.action, opts.action))
  const where = conds.length ? and(...conds) : undefined

  const [items, [{ total }]] = await Promise.all([
    db.select().from(auditLog).where(where).orderBy(desc(auditLog.createdAt)).limit(opts.limit).offset(opts.offset),
    db.select({ total: count() }).from(auditLog).where(where),
  ])
  return { items, total: Number(total) }
}
