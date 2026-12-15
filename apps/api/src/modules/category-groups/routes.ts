import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { audit } from '../../lib/audit'
import * as svc from './service'

const body = z.object({
  groups: z.array(z.object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(1, 'Give every group a name').max(40),
    categoryIds: z.array(z.string().uuid()).max(200),
  })).max(svc.MAX_GROUPS),
})

export async function categoryGroupRoutes(app: FastifyInstance) {
  app.get('/category-groups', async () => svc.getGroups(app.db))

  app.put('/category-groups', async (req) => {
    const input = body.parse(req.body)
    await svc.setGroups(app.db, input)
    await audit(app.db, req, { action: 'update', entity: 'category-groups', entityId: 'category-groups', summary: `Arranged ${input.groups.length} category groups` })
    return svc.getGroups(app.db)
  })
}
