import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { fileURLToPath } from 'node:url'
import { loadConfig } from '../config'
import { createDb } from './client'

export async function runMigrations(db: ReturnType<typeof createDb>['db']) {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) })
}

// `npm run db:migrate`
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const config = loadConfig()
  const { db, pool } = createDb(config.DATABASE_URL, 1)
  await runMigrations(db)
  await pool.end()
  console.log('Migrations applied')
}
