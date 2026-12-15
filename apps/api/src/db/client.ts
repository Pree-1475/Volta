import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from './schema'

export function createDb(connectionString: string, max: number) {
  // Neon requires TLS; the local dev database does not offer it.
  const local = /127\.0\.0\.1|localhost/.test(connectionString)
  const pool = new pg.Pool({ connectionString, max, ssl: local ? false : { rejectUnauthorized: true }, idleTimeoutMillis: 30_000 })
  // Neon (or the network) can close a connection that is sitting idle. Without a listener Node treats that as an
  // unhandled error and the whole server exits; with one, the pool drops the dead connection and opens another.
  pool.on('error', (err) => console.error('Database connection dropped; the pool will reconnect:', err.message))
  return { db: drizzle(pool, { schema }), pool }
}

export type Db = ReturnType<typeof createDb>['db']
/** Either the root db or a transaction handle: both accept the same queries. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
export type Executor = Db | Tx
