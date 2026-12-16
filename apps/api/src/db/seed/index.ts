import { eq } from 'drizzle-orm'
import type { Db } from '../client'
import { users } from '../schema'
import { hashPassword } from '../../lib/password'
import type { Storage } from '../../lib/storage'
import { seedCatalogue } from './catalogue'
import { seedPages } from './pages'
import { seedSite } from './site'

/** First-run content for a new database: owner account, catalogue, site settings and pages. Safe to run again. */
export async function seedAll(db: Db, storage: Storage, owner: { username: string; password: string }) {
  let [row] = await db.select({ id: users.id }).from(users).where(eq(users.username, owner.username)).limit(1)
  if (!row) {
    ;[row] = await db.insert(users).values({ username: owner.username, name: 'Vesenti Owner', role: 'owner', passwordHash: await hashPassword(owner.password) }).returning({ id: users.id })
  }
  const { prodIds } = await seedCatalogue(db, storage)
  await seedSite(db)
  await seedPages({ db, storage, prodIds, ownerId: row!.id })
}
