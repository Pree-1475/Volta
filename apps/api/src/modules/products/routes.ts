import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { productInput } from '@volta/shared'
import { audit } from '../../lib/audit'
import * as svc from './service'

const idParam = z.object({ id: z.string().uuid() })
const listQuery = z.object({
  q: z.string().max(80).optional(),
  ids: z.string().max(8000).transform((s) => s.split(',').filter(Boolean)).pipe(z.array(z.string().uuid()).max(200)).optional(),
  category: z.string().uuid().optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
  featured: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
})
const bulkBody = z
  .object({
    ids: z.array(z.string().uuid()).min(1).max(500),
    status: z.enum(['draft', 'active', 'archived']).optional(),
    featured: z.boolean().optional(),
  })
  .refine((b) => b.status !== undefined || b.featured !== undefined, 'Choose what to change')
const importBody = z.object({
  csv: z.string().min(1),
  dryRun: z.boolean().default(true),
})

export async function productRoutes(app: FastifyInstance) {
  app.get('/products', async (req) => {
    const q = listQuery.parse(req.query)
    return svc.listProducts(app.db, q)
  })

  app.get('/products/export', async (_, reply) => {
    const csv = await svc.exportProductsCsv(app.db)
    return reply.header('Content-Type', 'text/csv; charset=utf-8').header('Content-Disposition', 'attachment; filename="products.csv"').send(csv)
  })

  app.post('/products/import', async (req) => {
    const { csv, dryRun } = importBody.parse(req.body)
    const res = await svc.importProductsCsv(app.db, csv, dryRun)
    if (!dryRun) {
      await audit(app.db, req, { action: 'create', entity: 'product', summary: `Imported ${res.results.filter((r) => r.action !== 'error').length} products via CSV` })
    }
    return res
  })

  app.post('/products/bulk', async (req) => {
    const { ids, ...change } = bulkBody.parse(req.body)
    const res = await svc.bulkUpdate(app.db, ids, change)
    const what = [change.status && `set to ${change.status}`, change.featured !== undefined && (change.featured ? 'featured' : 'unfeatured')].filter(Boolean).join(', ')
    await audit(app.db, req, { action: 'update', entity: 'product', summary: `${res.updated} products ${what}` })
    return res
  })

  app.get('/products/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    return svc.getProduct(app.db, id)
  })

  app.post('/products', async (req, reply) => {
    const input = productInput.parse(req.body)
    const row = await svc.createProduct(app.db, input)
    await audit(app.db, req, { action: 'create', entity: 'product', entityId: row.id, summary: `Created product ${row.name}` })
    return reply.status(201).send(row)
  })

  app.put('/products/:id', async (req) => {
    const { id } = idParam.parse(req.params)
    const input = productInput.parse(req.body)
    const row = await svc.updateProduct(app.db, id, input)
    await audit(app.db, req, { action: 'update', entity: 'product', entityId: id, summary: `Updated product ${row.name}` })
    return row
  })

  app.delete('/products/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params)
    await svc.deleteProduct(app.db, id)
    await audit(app.db, req, { action: 'delete', entity: 'product', entityId: id, summary: 'Deleted product' })
    return reply.status(204).send()
  })
}
