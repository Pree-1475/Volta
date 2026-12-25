import { buildApp } from './app'
import { loadConfig } from './config'
import { createDb } from './db/client'
import { createMailer } from './lib/mailer'
import { createStorage } from './lib/storage'

const config = loadConfig()
const { db, pool } = createDb(config.DATABASE_URL, config.DB_POOL_MAX)
const app = await buildApp({ config, db, storage: createStorage(config), mailer: createMailer(config) })

// Cloud Run sends SIGTERM before stopping an instance: finish in-flight requests, then close the pool.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, async () => {
    await app.close()
    await pool.end()
    process.exit(0)
  })
}

await app.listen({ port: config.PORT, host: '0.0.0.0' })
