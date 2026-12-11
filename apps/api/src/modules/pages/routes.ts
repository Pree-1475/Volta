import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { pageInput } from '@volta/shared'
import { audit } from '../../lib/audit'
import { signPreviewToken } from '../../lib/tokens'
import * as svc from './service'

const idParam = z.object({ id: z.string().uuid() })
const restoreParam = z.object({ id: z.string().uuid(), number: z.coerce.number().int().min(1) })
const draftBody = z.object({ blocks: z.array(z.unknown()) })
const publishBody = z.object({ note: z.string().max(500).optional() }).default({})
const previewBody = z.object({ blocks: z.array(z.unknown()) })

export async function pageRoutes(app: FastifyInstance) {
  app.get('/pages', async () => ({ items: await svc.listPages(app.db) }))

  app.get('/pages/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    return svc.getPage(app.db, id)
  })

  app.post('/pages', async (req, reply) => {
    const input = pageInput.parse(req.body)
    const row = await svc.createPage(app.db, input)
    await audit(app.db, req, { action: 'create', entity: 'page', entityId: row.id, summary: `Created page /${row.slug}` })
    return reply.status(201).send(row)
  })

  app.put('/pages/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const input = pageInput.parse(req.body)
    const row = await svc.updatePageMeta(app.db, id, input)
    await audit(app.db, req, { action: 'update', entity: 'page', entityId: id, summary: `Updated page /${row.slug}` })
    return row
  })

  app.put('/pages/:id/draft', async (req) => {
    const { id } = idParam.parse(req.params)
    const { blocks } = draftBody.parse(req.body)
    return svc.saveDraft(app.db, id, blocks)
  })

  app.post('/pages/:id/publish', async (req) => {
    const { id } = idParam.parse(req.params)
    const { note } = publishBody.parse(req.body ?? {})
    const ver = await svc.publishPage(app.db, id, req.user!.id, note)
    await audit(app.db, req, { action: 'publish', entity: 'page', entityId: id, summary: `Published version ${ver.number}` })
    return ver
  })

  app.post('/pages/:id/unpublish', async (req) => {
    const { id } = idParam.parse(req.params)
    const row = await svc.unpublishPage(app.db, id)
    await audit(app.db, req, { action: 'update', entity: 'page', entityId: id, summary: `Unpublished page /${row.slug}` })
    return row
  })

  app.post('/pages/:id/restore/:number', async (req) => {
    const { id, number } = restoreParam.parse(req.params)
    const row = await svc.restoreVersion(app.db, id, number)
    await audit(app.db, req, { action: 'restore', entity: 'page', entityId: id, summary: `Restored version ${number} to draft` })
    return row
  })

  app.delete('/pages/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params)
    await svc.deletePage(app.db, id)
    await audit(app.db, req, { action: 'delete', entity: 'page', entityId: id, summary: 'Deleted page' })
    return reply.status(204).send()
  })

  app.post('/pages/:id/preview', async (req) => {
    const { id } = idParam.parse(req.params)
    await svc.getPage(app.db, id)
    const { blocks } = previewBody.parse(req.body)
    return { blocks: await svc.previewBlocks(app.db, app.storage, blocks) }
  })

  app.get('/pages/:id/preview-link', async (req) => {
    const { id } = idParam.parse(req.params)
    const page = await svc.getPage(app.db, id)
    const token = signPreviewToken(page.id, app.config.SESSION_SECRET)
    const path = page.slug === 'home' ? '/' : `/${page.slug}`
    return { token, url: `${path}?preview=${encodeURIComponent(token)}` }
  })
}
