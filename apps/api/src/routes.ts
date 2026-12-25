import type { FastifyInstance } from 'fastify'
import { requireAuth } from './plugins/auth'
import { accountRoutes, loginRoutes } from './modules/auth/routes'
import { auditRoutes } from './modules/audit/routes'
import { categoryGroupRoutes } from './modules/category-groups/routes'
import { categoryRoutes } from './modules/categories/routes'
import { collectionRoutes } from './modules/collections/routes'
import { dashboardRoutes } from './modules/dashboard/routes'
import { featuredRoutes } from './modules/featured/routes'
import { filterRoutes } from './modules/filters/routes'
import { globalRoutes } from './modules/globals/routes'
import { mediaRoutes } from './modules/media/routes'
import { adminOrderRoutes } from './modules/orders/routes'
import { pageRoutes } from './modules/pages/routes'
import { productRoutes } from './modules/products/routes'
import { publicRoutes, seoRootRoutes } from './modules/public/routes'
import { redirectRoutes } from './modules/redirects/routes'
import { reviewRoutes } from './modules/reviews/routes'
import { createNotFoundHandler, siteRoutes } from './modules/site/routes'
import { subscriberRoutes } from './modules/subscribers/routes'
import { userRoutes } from './modules/users/routes'

/** All HTTP routes. Admin routes sit behind the session hook; public routes do not. */
export async function registerRoutes(app: FastifyInstance) {
  app.get('/healthz', async () => ({ ok: true }))

  await app.register(seoRootRoutes)
  await app.register(publicRoutes, { prefix: '/api/public' })
  await app.register(siteRoutes)
  app.setNotFoundHandler(await createNotFoundHandler(app))

  await app.register(
    async (admin) => {
      await admin.register(loginRoutes)
      await admin.register(async (secured) => {
        secured.addHook('preHandler', requireAuth)
        await secured.register(accountRoutes)
        await secured.register(auditRoutes)
        await secured.register(categoryRoutes)
        await secured.register(categoryGroupRoutes)
        await secured.register(collectionRoutes)
        await secured.register(dashboardRoutes)
        await secured.register(featuredRoutes)
        await secured.register(filterRoutes)
        await secured.register(globalRoutes)
        await secured.register(mediaRoutes)
        await secured.register(adminOrderRoutes)
        await secured.register(pageRoutes)
        await secured.register(productRoutes)
        await secured.register(redirectRoutes)
        await secured.register(reviewRoutes)
        await secured.register(subscriberRoutes)
        await secured.register(userRoutes)
      })
    },
    { prefix: '/api/admin' },
  )
}
