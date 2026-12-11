import fs from 'node:fs/promises'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import type { Executor } from '../client'
import { media } from '../schema'
import { SEED_PHOTOS_DIR } from '../../lib/paths'
import type { Storage } from '../../lib/storage'
import { uploadImage } from '../../modules/media/service'

/** Imports a bundled photo through the normal upload pipeline (so it gets responsive variants). Reuses it if already imported. */
export async function ensureMedia(db: Executor, storage: Storage, relPath: string, alt: string): Promise<string> {
  const filename = path.basename(relPath)
  const [existing] = await db.select({ id: media.id }).from(media).where(eq(media.filename, filename)).limit(1)
  if (existing) return existing.id
  const buffer = await fs.readFile(path.join(SEED_PHOTOS_DIR, relPath))
  const row = await uploadImage(db, storage, { buffer, filename }, null)
  if (alt) await db.update(media).set({ altDefault: alt }).where(eq(media.id, row.id))
  return row.id
}
