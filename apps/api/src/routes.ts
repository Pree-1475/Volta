import type { FastifyInstance } from 'fastify'
import { requireAuth } from './plugins/auth'
import { accountRoutes, loginRoutes } from './modules/auth/routes'
import { mediaRoutes } from './modules/media/routes'
import { userRoutes } from './modules/users/routes'

/** All HTTP routes. Admin routes sit behind the session hook; public routes (to be added) do not. */
export async function registerRoutes(app: FastifyInstance) {
  app.get('/healthz', async () => ({ ok: true }))

  await app.register(
    async (admin) => {
      await admin.register(loginRoutes)
      await admin.register(async (secured) => {
        secured.addHook('preHandler', requireAuth)
        await secured.register(accountRoutes)
        await secured.register(mediaRoutes)
        await secured.register(userRoutes)
      })
    },
    { prefix: '/api/admin' },
  )
}
