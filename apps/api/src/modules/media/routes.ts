import type { FastifyInstance } from 'fastify'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { media } from '../../db/schema'
import { audit } from '../../lib/audit'
import { badRequest, notFound } from '../../lib/http'
import { deleteMedia, listMedia, toDto, uploadImage } from './service'

const idParam = z.object({ id: z.string().uuid() })
const listQuery = z.object({ search: z.string().trim().max(100).optional(), ids: z.string().transform((s) => s.split(',').filter(Boolean)).pipe(z.array(z.string().uuid()).max(100)).optional(), limit: z.coerce.number().int().min(1).max(100).default(48), offset: z.coerce.number().int().min(0).default(0) })

export async function mediaRoutes(app: FastifyInstance) {
  app.get('/media', async (req) => {
    const { rows, total } = await listMedia(app.db, listQuery.parse(req.query))
    return { items: rows.map((r) => toDto(app.storage, r)), total }
  })

  app.post('/media', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (req, reply) => {
    const file = await req.file()
    if (!file) throw badRequest('Choose an image to upload')
    const buffer = await file.toBuffer()
    const row = await uploadImage(app.db, app.storage, { buffer, filename: file.filename || 'image' }, req.user!.id)
    await audit(app.db, req, { action: 'upload', entity: 'media', entityId: row.id, summary: `Uploaded ${row.filename}` })
    return reply.status(201).send(toDto(app.storage, row))
  })

  app.patch('/media/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const { altDefault } = z.object({ altDefault: z.string().trim().max(300) }).parse(req.body)
    const [row] = await app.db.update(media).set({ altDefault }).where(eq(media.id, id)).returning()
    if (!row) throw notFound('Image')
    return toDto(app.storage, row)
  })

  app.delete('/media/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params)
    const row = await deleteMedia(app.db, app.storage, id)
    await audit(app.db, req, { action: 'delete', entity: 'media', entityId: id, summary: `Deleted ${row.filename}` })
    return reply.status(204).send()
  })
}
