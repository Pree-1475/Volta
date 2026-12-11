import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { categoryInput } from '@volta/shared'
import { audit } from '../../lib/audit'
import * as svc from './service'

const idParam = z.object({ id: z.string().uuid() })

export async function categoryRoutes(app: FastifyInstance) {
  app.get('/categories', async () => ({ items: await svc.listCategories(app.db) }))

  app.get('/categories/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    return svc.getCategory(app.db, id)
  })

  app.post('/categories', async (req, reply) => {
    const input = categoryInput.parse(req.body)
    const row = await svc.createCategory(app.db, input)
    await audit(app.db, req, { action: 'create', entity: 'category', entityId: row.id, summary: `Created category ${row.name}` })
    return reply.status(201).send(row)
  })

  app.put('/categories/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const input = categoryInput.parse(req.body)
    const row = await svc.updateCategory(app.db, id, input)
    await audit(app.db, req, { action: 'update', entity: 'category', entityId: id, summary: `Updated category ${row.name}` })
    return row
  })

  app.delete('/categories/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params)
    await svc.deleteCategory(app.db, id)
    await audit(app.db, req, { action: 'delete', entity: 'category', entityId: id, summary: 'Deleted category' })
    return reply.status(204).send()
  })
}
