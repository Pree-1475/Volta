import type { FastifyInstance } from 'fastify'
import { getDashboard } from './service'

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/dashboard', async () => getDashboard(app.db))
}
