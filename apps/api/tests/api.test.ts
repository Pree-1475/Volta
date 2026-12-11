import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildApp } from '../src/app'
import { loadConfig } from '../src/config'
import { createDb } from '../src/db/client'
import { users } from '../src/db/schema'
import { hashPassword } from '../src/lib/password'
import { createStorage } from '../src/lib/storage'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

describe('Volta API', () => {
  let pg: PGlite
  let server: PGLiteSocketServer
  let app: Awaited<ReturnType<typeof buildApp>>['app']
  let closeDb: () => Promise<void>
  let cookie = ''
  let csrf = ''

  beforeAll(async () => {
    pg = new PGlite()
    await pg.waitReady
    server = new PGLiteSocketServer({ db: pg, port: 54339, host: '127.0.0.1' })
    await server.start()

    const url = 'postgres://postgres:postgres@127.0.0.1:54339/postgres'
    const { db, pool } = createDb(url, 1)
    await migrate(db, { migrationsFolder: path.resolve(__dirname, '../drizzle') })

    await db.insert(users).values({
      email: 'admin@volta.in',
      name: 'Admin',
      role: 'owner',
      passwordHash: await hashPassword('secret-pass-123'),
    })
    await pool.end()

    process.env.DATABASE_URL = url
    process.env.DB_POOL_MAX = '1'
    process.env.SESSION_SECRET = 'test-secret-at-least-32-characters-long'
    process.env.NODE_ENV = 'test'

    const config = loadConfig()
    const { db: appDb, pool: appPool } = createDb(config.DATABASE_URL, config.DB_POOL_MAX)
    const storage = createStorage(config)
    app = await buildApp({ config, db: appDb, storage })
    closeDb = async () => {
      await app.close()
      await appPool.end()
      await server.stop()
      await pg.close()
    }
  })

  afterAll(async () => {
    await closeDb?.()
  })

  it('returns /healthz ok and 401 on unauthenticated admin routes', async () => {
    const h = await app.inject({ method: 'GET', url: '/healthz' })
    expect(h.statusCode).toBe(200)
    expect(h.json()).toEqual({ ok: true })

    const unauth = await app.inject({ method: 'GET', url: '/api/admin/categories' })
    expect(unauth.statusCode).toBe(401)
  })

  it('logs in, enforces CSRF on mutations, and creates/lists/conflicts categories', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/admin/auth/login',
      payload: { email: 'admin@volta.in', password: 'secret-pass-123' },
    })
    expect(login.statusCode).toBe(200)
    csrf = login.json().csrfToken
    const setCookie = login.headers['set-cookie']
    cookie = Array.isArray(setCookie) ? setCookie[0]!.split(';')[0]! : String(setCookie).split(';')[0]!

    const noCsrf = await app.inject({
      method: 'POST',
      url: '/api/admin/categories',
      headers: { cookie },
      payload: { slug: 'rings', name: 'Rings', status: 'active' },
    })
    expect(noCsrf.statusCode).toBe(403)

    const created = await app.inject({
      method: 'POST',
      url: '/api/admin/categories',
      headers: { cookie, 'x-csrf-token': csrf },
      payload: { slug: 'rings', name: 'Rings', status: 'active' },
    })
    expect(created.statusCode).toBe(201)

    const dup = await app.inject({
      method: 'POST',
      url: '/api/admin/categories',
      headers: { cookie, 'x-csrf-token': csrf },
      payload: { slug: 'rings', name: 'Rings 2', status: 'active' },
    })
    expect(dup.statusCode).toBe(409)
  })

  it('handles page draft, publish, version numbering, and restore', async () => {
    const p = await app.inject({
      method: 'POST',
      url: '/api/admin/pages',
      headers: { cookie, 'x-csrf-token': csrf },
      payload: { slug: 'about', title: 'About', template: 'content', seo: { title: '', description: '', imageId: null } },
    })
    expect(p.statusCode).toBe(201)
    const pageId = p.json().id

    // Unpublished page returns 404 publicly
    const pub404 = await app.inject({ method: 'GET', url: '/api/public/pages/about' })
    expect(pub404.statusCode).toBe(404)

    await app.inject({
      method: 'PUT',
      url: `/api/admin/pages/${pageId}/draft`,
      headers: { cookie, 'x-csrf-token': csrf },
      payload: { blocks: [{ id: 'b1', type: 'rich_text', visible: true, props: { heading: 'Hi', body: 'Hello' } }] },
    })

    const v1 = await app.inject({
      method: 'POST',
      url: `/api/admin/pages/${pageId}/publish`,
      headers: { cookie, 'x-csrf-token': csrf },
      payload: { note: 'v1' },
    })
    expect(v1.statusCode).toBe(200)
    expect(v1.json().number).toBe(1)

    const pub200 = await app.inject({ method: 'GET', url: '/api/public/pages/about' })
    expect(pub200.statusCode).toBe(200)
    expect(pub200.json().blocks).toHaveLength(1)

    const restored = await app.inject({
      method: 'POST',
      url: `/api/admin/pages/${pageId}/restore/1`,
      headers: { cookie, 'x-csrf-token': csrf },
    })
    expect(restored.statusCode).toBe(200)
  })

  it('supports public subscribe idempotency and pincode check', async () => {
    const s1 = await app.inject({ method: 'POST', url: '/api/public/subscribe', payload: { email: 'test@example.com' } })
    expect(s1.statusCode).toBe(200)
    const s2 = await app.inject({ method: 'POST', url: '/api/public/subscribe', payload: { email: 'test@example.com' } })
    expect(s2.statusCode).toBe(200)

    const pin = await app.inject({ method: 'POST', url: '/api/public/pincode-check', payload: { pincode: '400001' } })
    expect(pin.statusCode).toBe(200)
    expect(pin.json().serviceable).toBe(true)
  })
})
