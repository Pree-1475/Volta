import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import * as svc from './service'

const querySchema = z.object({
  entity: z.string().optional(),
  action: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
})

export async function auditRoutes(app: FastifyInstance) {
  app.get('/audit', async (req) => {
    const q = querySchema.parse(req.query)
    return svc.listAudit(app.db, q)
  })
}
