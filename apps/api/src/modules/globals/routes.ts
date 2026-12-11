import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { audit } from '../../lib/audit'
import { badRequest } from '../../lib/http'
import * as svc from './service'

const keyParam = z.object({ key: z.string() })

export async function globalRoutes(app: FastifyInstance) {
  app.get('/globals', async () => ({ items: await svc.listGlobals(app.db) }))

  app.put('/globals/:key/draft', async (req) => {
    const { key } = keyParam.parse(req.params)
    if (!svc.isGlobalKey(key)) throw badRequest(`Unknown global key: ${key}`)
    const row = await svc.saveGlobalDraft(app.db, key, req.body)
    await audit(app.db, req, { action: 'update', entity: 'global', entityId: key, summary: `Saved draft for ${key}` })
    return row
  })

  app.post('/globals/:key/publish', async (req) => {
    const { key } = keyParam.parse(req.params)
    if (!svc.isGlobalKey(key)) throw badRequest(`Unknown global key: ${key}`)
    const row = await svc.publishGlobal(app.db, key)
    await audit(app.db, req, { action: 'publish', entity: 'global', entityId: key, summary: `Published ${key}` })
    return row
  })

  app.delete('/globals/:key/draft', async (req) => {
    const { key } = keyParam.parse(req.params)
    if (!svc.isGlobalKey(key)) throw badRequest(`Unknown global key: ${key}`)
    const row = await svc.discardGlobalDraft(app.db, key)
    await audit(app.db, req, { action: 'delete', entity: 'global', entityId: key, summary: `Discarded draft for ${key}` })
    return row
  })

  app.get('/settings', async () => svc.getSettings(app.db))

  app.put('/settings', async (req) => {
    const updated = await svc.updateSettings(app.db, req.body)
    await audit(app.db, req, { action: 'update', entity: 'settings', entityId: 'settings', summary: 'Updated site settings' })
    return updated
  })
}
