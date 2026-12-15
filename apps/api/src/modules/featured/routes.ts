import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { audit } from '../../lib/audit'
import * as svc from './service'

const body = z.object({
  productIds: z.array(z.string().uuid()).max(svc.MAX_FEATURED_PRODUCTS),
  categoryIds: z.array(z.string().uuid()).max(svc.MAX_FEATURED_CATEGORIES),
})

export async function featuredRoutes(app: FastifyInstance) {
  app.get('/featured', async () => svc.getFeatured(app.db))

  app.put('/featured', async (req) => {
    const input = body.parse(req.body)
    await svc.setFeatured(app.db, input)
    await audit(app.db, req, { action: 'update', entity: 'featured', entityId: 'featured', summary: `Featured ${input.productIds.length} products and ${input.categoryIds.length} categories` })
    return svc.getFeatured(app.db)
  })
}
