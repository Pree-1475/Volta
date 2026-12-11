import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { audit } from '../../lib/audit'
import * as svc from './service'

const idParam = z.object({ id: z.string().uuid() })

export async function subscriberRoutes(app: FastifyInstance) {
  app.get('/subscribers', async () => ({ items: await svc.listSubscribers(app.db) }))

  app.get('/subscribers/export', async (_, reply) => {
    const rows = await svc.listSubscribers(app.db)
    const lines = ['email,source,created_at', ...rows.map((r) => `${JSON.stringify(r.email)},${JSON.stringify(r.source)},${r.createdAt.toISOString()}`)]
    return reply.header('Content-Type', 'text/csv; charset=utf-8').header('Content-Disposition', 'attachment; filename="subscribers.csv"').send(lines.join('\n'))
  })

  app.delete('/subscribers/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params)
    await svc.deleteSubscriber(app.db, id)
    await audit(app.db, req, { action: 'delete', entity: 'subscriber', entityId: id, summary: 'Deleted subscriber' })
    return reply.status(204).send()
  })
}
