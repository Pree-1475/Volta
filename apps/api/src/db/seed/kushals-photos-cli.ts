import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { and, inArray, isNull, notExists, eq, gte, sql } from 'drizzle-orm'
import { loadConfig } from '../../config'
import { createStorage } from '../../lib/storage'
import { createDb } from '../client'
import { categories, collections, globals, media, pageVersions, pages, productMedia } from '../schema'
import { detachThumbnails, removeReplacedPhotos, syncKushalsPhotos } from './kushals-photos'

/**
 * `npm run db:sync-kushals-photos`            replace each imported product's single thumbnail with all of its full-size photos
 * `npm run db:sync-kushals-photos -- cleanup` delete the replaced thumbnails nothing uses any more
 * `npm run db:sync-kushals-photos -- cleanup thumbnails` also detach and delete every remaining low-resolution thumbnail
 *
 * Files are written to a local folder (LOCAL_MEDIA_DIR, with STORAGE_DRIVER=local) and copied to the bucket with
 * `gcloud storage cp` in batches, because a laptop has no service-account credentials. PHOTO_LIMIT limits a trial run.
 */
const BUCKET = process.env.GCS_BUCKET ?? ''
const PROJECT = process.env.GCP_PROJECT ?? ''
const WORK = path.resolve(process.env.PHOTO_WORK_DIR ?? 'seed-assets/kushals')
const gcloud = (args: string[], input?: string) => execFileSync('gcloud', [...args, '--project', PROJECT], { input, stdio: ['pipe', 'inherit', 'inherit'] })

async function main() {
  if (!BUCKET || !PROJECT) throw new Error('Set GCS_BUCKET and GCP_PROJECT (the bucket the shop serves photos from)')
  const config = loadConfig()
  if (config.STORAGE_DRIVER !== 'local') throw new Error('Run with STORAGE_DRIVER=local; files are copied to the bucket by this command')
  const { db, pool } = createDb(config.DATABASE_URL, config.DB_POOL_MAX)
  try {
    const replacedFile = path.join(WORK, 'replaced-media.txt')
    if (process.argv[2] === 'cleanup') {
      if (process.argv[3] === 'thumbnails') {
        const { hidden, ids } = await detachThumbnails(db)
        await fs.appendFile(replacedFile, ids.join('\n') + '\n')
        console.log(`Hid ${hidden} visible products that had only a thumbnail; detached ${ids.length} thumbnails.`)
      }
      // Photos a stopped run uploaded but never attached to a product: no uploader, new, and used by no product.
      if (process.env.ORPHANS_SINCE) {
        const orphans = await db.select({ id: media.id }).from(media).where(and(isNull(media.uploadedBy), gte(media.createdAt, new Date(process.env.ORPHANS_SINCE)), notExists(db.select({ one: sql`1` }).from(productMedia).where(eq(productMedia.mediaId, media.id)))))
        await fs.appendFile(replacedFile, orphans.map((o) => o.id).join('\n') + '\n')
        console.log(`${orphans.length} unattached photos from stopped runs added to the clean-up.`)
      }
      const result = await removeReplacedPhotos(db, replacedFile, async (ids) => {
        const used = new Set<string>()
        const blobs = [
          ...(await db.select({ t: sql<string>`${pages.draftBlocks}::text` }).from(pages)),
          ...(await db.select({ t: sql<string>`${pageVersions.blocks}::text` }).from(pageVersions)),
          ...(await db.select({ t: sql<string>`${globals.published}::text || coalesce(${globals.draft}::text, '')` }).from(globals)),
        ].map((r) => r.t).join('\n')
        for (const id of ids) if (blobs.includes(id)) used.add(id)
        for (const r of await db.select({ id: categories.imageId }).from(categories).where(inArray(categories.imageId, ids))) if (r.id) used.add(r.id)
        for (const r of await db.select({ id: collections.heroMediaId }).from(collections).where(inArray(collections.heroMediaId, ids))) if (r.id) used.add(r.id)
        return used
      })
      console.log(`Removed ${result.removed} replaced photos from the database; ${result.kept} still in use were kept.`)
      for (let i = 0; i < result.folders.length; i += 400) {
        try {
          // Folders of photos that never reached the bucket do not exist there; that is fine.
          gcloud(['storage', 'rm', '--recursive', '--continue-on-error', ...result.folders.slice(i, i + 400).map((k) => `gs://${BUCKET}/${k}`)])
        } catch { console.log('Some folders were not in the bucket (never uploaded); continuing.') }
      }
      console.log(`Deleted ${result.folders.length} folders from the bucket.`)
      return
    }

    const localMedia = path.resolve(config.LOCAL_MEDIA_DIR)
    // The 1,200px version is the same picture as the original (the source is 1,000-1,200px), so the original is not stored.
    const files = createStorage(config)
    const storage = { ...files, put: (key: string, body: Buffer, type: string) => (/\/original\./.test(key) ? Promise.resolve() : files.put(key, body, type)) }
    const outcome = await syncKushalsPhotos(db, storage, {
      cacheFile: path.join(WORK, 'source-listing.json'),
      replacedFile,
      limit: process.env.PHOTO_LIMIT ? Number(process.env.PHOTO_LIMIT) : undefined,
      flush: async () => {
        // A plain copy: rsync would first list everything already in the bucket, which takes minutes once it holds tens of thousands of files.
        gcloud(['storage', 'cp', '--recursive', '--cache-control', 'public, max-age=31536000, immutable', path.join(localMedia, 'm'), `gs://${BUCKET}/`])
        await fs.rm(path.join(localMedia, 'm'), { recursive: true, force: true })
      },
    })
    console.log(`Done: ${outcome.done} products, ${outcome.photos} photos.`)
  } finally {
    await pool.end()
  }
}

main().catch((err) => { console.error(err); process.exit(1) })
