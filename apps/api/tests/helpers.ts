import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildApp } from '../src/app'
import { loadConfig } from '../src/config'
import { createDb } from '../src/db/client'
import { runMigrations } from '../src/db/migrate'
import { seedAll } from '../src/db/seed'
import type { Mailer, MailMessage } from '../src/lib/mailer'
import { createStorage } from '../src/lib/storage'

export const OWNER = { username: 'owner', password: 'secret-pass-123' }

export type TestApp = Awaited<ReturnType<typeof startTestApp>>

/** An in-memory Postgres (PGlite) with migrations applied, optionally seeded, and the real app running on it. */
export async function startTestApp(opts: { port: number; withStorefront?: boolean; mailer?: Mailer }) {
  const pg = new PGlite()
  await pg.waitReady
  const server = new PGLiteSocketServer({ db: pg, port: opts.port, host: '127.0.0.1' })
  await server.start()
  const url = `postgres://postgres:postgres@127.0.0.1:${opts.port}/postgres`

  const mediaDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vesenti-media-'))
  const storefrontDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vesenti-storefront-'))
  if (opts.withStorefront) {
    fs.mkdirSync(path.join(storefrontDir, 'assets'))
    fs.writeFileSync(path.join(storefrontDir, 'assets', 'app-abc123.js'), 'console.log(1)')
    fs.writeFileSync(path.join(storefrontDir, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>')
    fs.writeFileSync(path.join(storefrontDir, 'index.html'), '<!doctype html><html><head><title>Vesenti</title><meta name="description" content=""></head><body><div id="root"></div></body></html>')
  }
  Object.assign(process.env, {
    DATABASE_URL: url, DB_POOL_MAX: '1', NODE_ENV: 'test', SESSION_SECRET: 'test-secret-at-least-32-characters-long',
    LOCAL_MEDIA_DIR: mediaDir, SITE_URL: 'https://shop.test',
  })
  if (opts.withStorefront) process.env.STOREFRONT_DIR = storefrontDir
  else delete process.env.STOREFRONT_DIR
  const config = loadConfig()
  const { db, pool } = createDb(config.DATABASE_URL, config.DB_POOL_MAX)
  await runMigrations(db)
  const storage = createStorage(config)
  await seedAll(db, storage, OWNER)

  const sentEmails: MailMessage[] = []
  const mailer: Mailer = opts.mailer ?? {
    enabled: true,
    async send(msg) {
      sentEmails.push(msg)
    },
  }

  const app = await buildApp({ config, db, storage, mailer })
  let cookie = ''
  let csrf = ''
  return {
    app, db, sentEmails,
    async login() {
      const res = await app.inject({ method: 'POST', url: '/api/admin/auth/login', payload: OWNER })
      csrf = res.json().csrfToken
      cookie = String(res.headers['set-cookie']).split(';')[0]!
    },
    /** An admin API call as the logged-in owner (CSRF header included for non-GET). */
    admin: (method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, payload?: object) =>
      app.inject({ method, url: `/api/admin${url}`, headers: { cookie, 'x-csrf-token': csrf }, payload }),
    async close() {
      await app.close()
      await pool.end()
      await server.stop()
      await pg.close()
      fs.rmSync(mediaDir, { recursive: true, force: true })
      fs.rmSync(storefrontDir, { recursive: true, force: true })
    },
  }
}
