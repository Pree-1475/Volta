import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { orderStatus } from '@volta/shared'
import { audit } from '../../lib/audit'
import * as svc from './service'

const orderNumberParam = z.object({ orderNumber: z.string().trim().min(4).max(40) })
const orderTokenQuery = z.object({ token: z.string().min(10).max(300) })
const idParam = z.object({ id: z.string().uuid() })
const adminListQuery = z.object({
  status: orderStatus.optional(),
  q: z.string().trim().max(80).optional(),
})

export async function publicOrderRoutes(app: FastifyInstance) {
  app.post('/orders', { config: { rateLimit: { max: 15, timeWindow: '1 minute' } } }, async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    return svc.createOrder(app.db, app.storage, req.body, app.config.SESSION_SECRET)
  })

  app.post('/orders/track', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    return svc.trackPublicOrder(app.db, req.body, app.config.SESSION_SECRET)
  })

  app.post('/orders/:orderNumber/confirm', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    const { orderNumber } = orderNumberParam.parse(req.params)
    return svc.confirmOrderUpi(app.db, orderNumber, req.body, app.config.SESSION_SECRET, {
      mailer: app.mailer,
      siteUrl: app.config.SITE_URL,
      log: req.log,
    })
  })

  app.get('/orders/:orderNumber', async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    const { orderNumber } = orderNumberParam.parse(req.params)
    const { token } = orderTokenQuery.parse(req.query)
    return svc.getPublicOrder(app.db, orderNumber, token, app.config.SESSION_SECRET)
  })
}

export async function adminOrderRoutes(app: FastifyInstance) {
  app.get('/orders', async (req) => {
    const query = adminListQuery.parse(req.query)
    return svc.listAdminOrders(app.db, query)
  })

  app.get('/orders/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    return svc.getAdminOrder(app.db, id)
  })

  app.patch('/orders/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const updated = await svc.updateAdminOrder(app.db, id, req.body, {
      mailer: app.mailer,
      siteUrl: app.config.SITE_URL,
      log: req.log,
    })
    await audit(app.db, req, {
      action: 'update',
      entity: 'order',
      entityId: id,
      summary: `Order ${updated.orderNumber} marked ${updated.status}`,
    })
    return updated
  })
}
