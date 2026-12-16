import { loadConfig } from '../../config'
import { createStorage } from '../../lib/storage'
import { createDb } from '../client'
import { seedAll } from './index'

/** `npm run db:seed` */
async function main() {
  const config = loadConfig()
  const isDev = config.NODE_ENV !== 'production'
  const username = process.env.SEED_ADMIN_USERNAME || (isDev ? 'owner' : '')
  const password = process.env.SEED_ADMIN_PASSWORD || (isDev ? 'vesenti-dev-admin' : '')
  if (!username || !password) throw new Error('Set SEED_ADMIN_USERNAME and SEED_ADMIN_PASSWORD to create the first owner')

  const { db, pool } = createDb(config.DATABASE_URL, config.DB_POOL_MAX)
  try {
    await seedAll(db, createStorage(config), { username, password })
    console.log(`Seed complete. Owner ID: ${username}${process.env.SEED_ADMIN_PASSWORD ? '' : ' (development password: vesenti-dev-admin)'}`)
  } finally {
    await pool.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
