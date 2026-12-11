import type { FastifyRequest } from 'fastify'
import { auditLog } from '../db/schema'
import type { Executor } from '../db/client'

interface Entry { action: 'create' | 'update' | 'delete' | 'publish' | 'restore' | 'login' | 'logout' | 'upload'; entity: string; entityId?: string; summary: string; detail?: unknown }

/** Records who changed what. Call after the change succeeds. */
export async function audit(db: Executor, req: FastifyRequest, e: Entry) {
  await db.insert(auditLog).values({
    userId: req.user?.id ?? null,
    username: req.user?.username ?? '',
    action: e.action,
    entity: e.entity,
    entityId: e.entityId ?? '',
    summary: e.summary,
    detail: e.detail ?? null,
  })
}
