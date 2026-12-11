import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { reviewInput } from '@volta/shared'
import { audit } from '../../lib/audit'
import * as svc from './service'

const idParam = z.object({ id: z.string().uuid() })
const listQuery = z.object({ status: z.enum(['pending', 'approved', 'rejected']).optional() })

export async function reviewRoutes(app: FastifyInstance) {
  app.get('/reviews', async (req) => {
    const { status } = listQuery.parse(req.query)
    return { items: await svc.listReviews(app.db, status) }
  })

  app.post('/reviews', async (req, reply) => {
    const input = reviewInput.parse(req.body)
    const row = await svc.createReview(app.db, input)
    await audit(app.db, req, { action: 'create', entity: 'review', entityId: row.id, summary: `Created review by ${row.author}` })
    return reply.status(201).send(row)
  })

  app.put('/reviews/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const input = reviewInput.parse(req.body)
    const row = await svc.updateReview(app.db, id, input)
    await audit(app.db, req, { action: 'update', entity: 'review', entityId: id, summary: `Updated review by ${row.author}` })
    return row
  })

  app.post('/reviews/:id/approve', async (req) => {
    const { id } = idParam.parse(req.params)
    const row = await svc.setReviewStatus(app.db, id, 'approved')
    await audit(app.db, req, { action: 'update', entity: 'review', entityId: id, summary: `Approved review by ${row.author}` })
    return row
  })

  app.post('/reviews/:id/reject', async (req) => {
    const { id } = idParam.parse(req.params)
    const row = await svc.setReviewStatus(app.db, id, 'rejected')
    await audit(app.db, req, { action: 'update', entity: 'review', entityId: id, summary: `Rejected review by ${row.author}` })
    return row
  })

  app.delete('/reviews/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params)
    await svc.deleteReview(app.db, id)
    await audit(app.db, req, { action: 'delete', entity: 'review', entityId: id, summary: 'Deleted review' })
    return reply.status(204).send()
  })
}
