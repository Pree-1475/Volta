import { loadConfig } from '../config'
import { createDb } from './client'
import { runMigrations } from './migrate'

/** `npm run db:migrate` (and the migrate job in production). Use the direct Neon connection, not the pooler. */
const { db, pool } = createDb(loadConfig().DATABASE_URL, 1)
try {
  await runMigrations(db)
  console.log('Migrations applied')
} finally {
  await pool.end()
}
