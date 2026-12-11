import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { redirectInput } from '@volta/shared'
import { audit } from '../../lib/audit'
import * as svc from './service'

const idParam = z.object({ id: z.string().uuid() })

export async function redirectRoutes(app: FastifyInstance) {
  app.get('/redirects', async () => ({ items: await svc.listRedirects(app.db) }))

  app.post('/redirects', async (req, reply) => {
    const input = redirectInput.parse(req.body)
    const row = await svc.createRedirect(app.db, input)
    await audit(app.db, req, { action: 'create', entity: 'redirect', entityId: row.id, summary: `${row.fromPath} -> ${row.toPath}` })
    return reply.status(201).send(row)
  })

  app.put('/redirects/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const input = redirectInput.parse(req.body)
    const row = await svc.updateRedirect(app.db, id, input)
    await audit(app.db, req, { action: 'update', entity: 'redirect', entityId: id, summary: `${row.fromPath} -> ${row.toPath}` })
    return row
  })

  app.delete('/redirects/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params)
    await svc.deleteRedirect(app.db, id)
    await audit(app.db, req, { action: 'delete', entity: 'redirect', entityId: id, summary: 'Deleted redirect' })
    return reply.status(204).send()
  })
}
