import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { collectionInput } from '@volta/shared'
import { audit } from '../../lib/audit'
import * as svc from './service'

const idParam = z.object({ id: z.string().uuid() })

export async function collectionRoutes(app: FastifyInstance) {
  app.get('/collections', async () => ({ items: await svc.listCollections(app.db) }))

  app.get('/collections/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    return svc.getCollection(app.db, id)
  })

  app.post('/collections', async (req, reply) => {
    const input = collectionInput.parse(req.body)
    const row = await svc.createCollection(app.db, input)
    await audit(app.db, req, { action: 'create', entity: 'collection', entityId: row.id, summary: `Created collection ${row.title}` })
    return reply.status(201).send(row)
  })

  app.put('/collections/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const input = collectionInput.parse(req.body)
    const row = await svc.updateCollection(app.db, id, input)
    await audit(app.db, req, { action: 'update', entity: 'collection', entityId: id, summary: `Updated collection ${row.title}` })
    return row
  })

  app.delete('/collections/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params)
    await svc.deleteCollection(app.db, id)
    await audit(app.db, req, { action: 'delete', entity: 'collection', entityId: id, summary: 'Deleted collection' })
    return reply.status(204).send()
  })
}
