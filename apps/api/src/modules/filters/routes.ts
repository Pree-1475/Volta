import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { filterDefinitionInput } from '@volta/shared'
import { audit } from '../../lib/audit'
import * as svc from './service'

const keyParam = z.object({ key: z.string().min(1) })

export async function filterRoutes(app: FastifyInstance) {
  app.get('/filters', async () => ({ items: await svc.listFilters(app.db) }))

  app.post('/filters', async (req, reply) => {
    const input = filterDefinitionInput.parse(req.body)
    const row = await svc.createFilter(app.db, input)
    await audit(app.db, req, { action: 'create', entity: 'filter', entityId: row.key, summary: `Created filter ${row.title}` })
    return reply.status(201).send(row)
  })

  app.put('/filters/:key', async (req) => {
    const { key } = keyParam.parse(req.params)
    const input = filterDefinitionInput.parse(req.body)
    const row = await svc.updateFilter(app.db, key, input)
    await audit(app.db, req, { action: 'update', entity: 'filter', entityId: key, summary: `Updated filter ${row.title}` })
    return row
  })

  app.delete('/filters/:key', async (req, reply) => {
    const { key } = keyParam.parse(req.params)
    await svc.deleteFilter(app.db, key)
    await audit(app.db, req, { action: 'delete', entity: 'filter', entityId: key, summary: `Deleted filter ${key}` })
    return reply.status(204).send()
  })
}
