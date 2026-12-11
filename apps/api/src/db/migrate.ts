import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { MIGRATIONS_DIR } from '../lib/paths'
import type { Db } from './client'

export const runMigrations = (db: Db) => migrate(db, { migrationsFolder: MIGRATIONS_DIR })
