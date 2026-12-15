import { loadConfig } from '../../config'
import { createStorage } from '../../lib/storage'
import { createDb } from '../client'
import { importKushalsCatalogue } from './kushals'

/** `npm run db:import-kushals`: loads the supplier catalogue into whichever database DATABASE_URL points at. */
async function main() {
  const config = loadConfig()
  const { db, pool } = createDb(config.DATABASE_URL, config.DB_POOL_MAX)
  try {
    await importKushalsCatalogue(db, createStorage(config))
  } finally {
    await pool.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
