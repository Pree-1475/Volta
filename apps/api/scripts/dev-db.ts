// A real Postgres (PGlite, in WebAssembly) on port 54329, so local development needs no Docker.
// Data persists in .data/pgdata. Production uses Neon; the app code is identical (plain `pg`).
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { mkdirSync } from 'node:fs'

mkdirSync('.data', { recursive: true })

const db = await PGlite.create('.data/pgdata')
const server = new PGLiteSocketServer({ db, port: 54329, host: '127.0.0.1' })
await server.start()
console.log('Dev database ready on postgres://postgres:postgres@127.0.0.1:54329/postgres')

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await server.stop()
    await db.close()
    process.exit(0)
  })
}
