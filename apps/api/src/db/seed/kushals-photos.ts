import fs from 'node:fs/promises'
import path from 'node:path'
import { and, asc, eq, exists, inArray, lt, notExists, sql } from 'drizzle-orm'
import type { Executor } from '../client'
import { media, productMedia, products } from '../schema'
import type { Storage } from '../../lib/storage'
import { uploadImage } from '../../modules/media/service'

const SOURCE = 'https://www.kushals.com/products.json'
const UA = 'Mozilla/5.0 (compatible; VesentiCatalogueSync/1.0)'
const MAX_PHOTOS = 40 // the product model holds at most 40; the source's most is 33
const NEW_PHOTO_MIN_WIDTH = 1000 // anything this wide came from this sync; the document's thumbnails are 300px
// The database is far away from a laptop (~250 ms a round trip), so work in parallel rather than wait on each step.
const PRODUCTS_AT_ONCE = 16
const DOWNLOADS_AT_ONCE = 6
const CHUNK = 160

interface SourceProduct { title: string; handle: string; body_html: string; images: Array<{ src: string; position: number }> }
export interface PhotoSyncOptions {
  /** Cache of the source listing, so a re-run does not fetch it again. */
  cacheFile: string
  /** Where replaced media ids are recorded, one per line, for the later clean-up. */
  replacedFile: string
  /** Called after each chunk's files are written locally and before the product rows point at them (copy them to the bucket here). */
  flush: () => Promise<void>
  limit?: number
  log?: (line: string) => void
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function get(url: string, tries = 5): Promise<Response> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } })
      if (res.ok) return res
      if (i >= tries || (res.status < 500 && res.status !== 429)) throw new Error(`${res.status} ${url}`)
    } catch (e) {
      if (i >= tries) throw e
    }
    await sleep(1500 * i)
  }
}

async function pool<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  let next = 0
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (next < items.length) await work(items[next++]!) }))
}

async function loadSource(cacheFile: string, log: (l: string) => void): Promise<SourceProduct[]> {
  try {
    return JSON.parse(await fs.readFile(cacheFile, 'utf8')) as SourceProduct[]
  } catch { /* not cached yet */ }
  const all: SourceProduct[] = []
  for (let page = 1; ; page++) {
    const { products: batch } = (await (await get(`${SOURCE}?limit=250&page=${page}`)).json()) as { products: Array<SourceProduct & Record<string, unknown>> }
    if (!batch.length) break
    for (const p of batch) all.push({ title: p.title, handle: p.handle, body_html: p.body_html ?? '', images: [...p.images].sort((a, b) => a.position - b.position).map((i) => ({ src: i.src, position: i.position })) })
    log(`listing page ${page}: ${all.length} products`)
    await sleep(1200) // one request every ~1.2 s is plenty for ~50 pages
  }
  await fs.mkdir(path.dirname(cacheFile), { recursive: true })
  await fs.writeFile(cacheFile, JSON.stringify(all))
  return all
}

const text = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()

/** The "Design No / Base Metal / Stone / Weight …" table on the source page. */
export function parseSpecs(html: string): Array<[string, string]> {
  const rows = [...html.matchAll(/<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/gi)]
  return rows.map(([, k, v]) => [text(k!).replace(/:$/, ''), text(v!)] as [string, string]).filter(([k, v]) => k && v)
}

const WHOLE_MATERIALS = ['Copper Alloy', '92.5 Silver']
const isSpecText = (s: string) => s === '' || /^[A-Za-z ]+: .+/.test(s) // written by the import, not by a person

export async function syncKushalsPhotos(db: Executor, storage: Storage, opts: PhotoSyncOptions) {
  const log = opts.log ?? console.log
  const source = await loadSource(opts.cacheFile, log)
  const byTitle = new Map<string, SourceProduct | null>()
  for (const s of source) byTitle.set(s.title, byTitle.has(s.title) ? null : s) // a title used twice is ambiguous: skip it

  // Only products the shop shows: hidden ones are not worth the storage, and get their photos if they are shown later.
  const rows = await db.select().from(products).where(eq(products.status, 'active'))
  const have = new Map<string, { count: number; firstWidth: number }>()
  for (const r of await db.select({ productId: productMedia.productId, sortOrder: productMedia.sortOrder, width: media.width }).from(productMedia).innerJoin(media, eq(media.id, productMedia.mediaId))) {
    const h = have.get(r.productId) ?? { count: 0, firstWidth: 0 }
    h.count++
    if (r.sortOrder === 0) h.firstWidth = r.width
    have.set(r.productId, h)
  }
  // Needs work when its photo is still the document's thumbnail, or when photos beyond those already loaded exist on the source.
  const todo = rows
    .map((p) => ({ p, s: byTitle.get(p.name), h: have.get(p.id) ?? { count: 0, firstWidth: 0 } }))
    .filter((x): x is { p: typeof rows[number]; s: SourceProduct; h: { count: number; firstWidth: number } } => !!x.s && x.s.images.length > 0 && (x.h.firstWidth < NEW_PHOTO_MIN_WIDTH || x.h.count < Math.min(x.s.images.length, MAX_PHOTOS)))
  const unmatched = rows.length - rows.filter((p) => byTitle.get(p.name)).length
  log(`${rows.length} products; ${todo.length} to refresh; ${unmatched} have no match on the source site`)

  const chosen = opts.limit ? todo.slice(0, opts.limit) : todo
  let done = 0
  let photos = 0
  for (let i = 0; i < chosen.length; i += CHUNK) {
    const chunk = chosen.slice(i, i + CHUNK)
    const uploaded = new Map<string, string[]>()

    await pool(chunk, PRODUCTS_AT_ONCE, async ({ p, s, h }) => {
      const ids: string[] = []
      // Photos already loaded from the source stay; only the ones after them are added.
      const start = h.firstWidth >= NEW_PHOTO_MIN_WIDTH ? h.count : 0
      const urls = s.images.slice(start, MAX_PHOTOS)
      const buffers: Array<Buffer | null> = new Array(urls.length).fill(null)
      await pool(urls.map((u, n) => ({ u, n })), DOWNLOADS_AT_ONCE, async ({ u, n }) => {
        try { buffers[n] = Buffer.from(await (await get(u.src)).arrayBuffer()) } catch (e) { log(`  skipped a photo of ${p.name}: ${(e as Error).message}`) }
      })
      for (const [n, body] of buffers.entries()) {
        if (!body) continue
        try {
          ids.push((await uploadImage(db, storage, { buffer: body, filename: `${s.handle}-${start + n + 1}.jpg` }, null)).id)
        } catch (e) { log(`  could not read photo ${n + 1} of ${p.name}: ${(e as Error).message}`) }
      }
      if (ids.length) uploaded.set(p.id, ids)
    })

    await opts.flush() // the files must be in the bucket before any product points at them

    await pool(chunk, PRODUCTS_AT_ONCE, async ({ p, s, h }) => {
      const ids = uploaded.get(p.id)
      if (!ids) return
      const start = h.firstWidth >= NEW_PHOTO_MIN_WIDTH ? h.count : 0
      const specs = parseSpecs(s.body_html)
      const baseMetal = specs.find(([k]) => k === 'Base Metal')?.[1] ?? ''
      const description = specs.filter(([k]) => k !== 'Design No' && k !== 'Base Metal').map(([k, v]) => `${k}: ${v}`).join(' · ')
      const set: Partial<typeof products.$inferInsert> = {}
      if (description && isSpecText(p.description)) set.description = description
      if (WHOLE_MATERIALS.includes(baseMetal) && (p.material === '' || baseMetal.startsWith(p.material))) {
        set.material = baseMetal
        set.attributes = { ...p.attributes, material: [baseMetal] }
      }
      const old = start === 0 ? await db.select({ mediaId: productMedia.mediaId }).from(productMedia).where(eq(productMedia.productId, p.id)).orderBy(asc(productMedia.sortOrder)) : []
      await db.transaction(async (tx) => {
        if (start === 0) await tx.delete(productMedia).where(eq(productMedia.productId, p.id))
        await tx.insert(productMedia).values(ids.map((mediaId, n) => ({ productId: p.id, mediaId, alt: start + n === 0 ? p.name : `${p.name}, photo ${start + n + 1}`, role: 'studio' as const, sortOrder: start + n })))
        if (Object.keys(set).length) await tx.update(products).set({ ...set, updatedAt: new Date() }).where(eq(products.id, p.id))
      })
      if (old.length) await fs.appendFile(opts.replacedFile, old.map((o) => o.mediaId).join('\n') + '\n')
      photos += ids.length
      done++
    })
    log(`${done}/${chosen.length} products, ${photos} photos`)
  }
  return { done, photos }
}

/**
 * Detaches the document's low-resolution thumbnails from every product, so none is left to show blurred.
 * A visible product whose only photos were thumbnails is hidden first (a live product with no photo looks broken);
 * showing it again and re-running the sync gives it its full-size photos. Returns the photo ids to delete.
 */
export async function detachThumbnails(db: Executor) {
  const thumb = (alias: typeof productMedia) => db.select({ one: sql`1` }).from(media).where(and(eq(media.id, alias.mediaId), lt(media.width, NEW_PHOTO_MIN_WIDTH)))
  const wide = db.select({ one: sql`1` }).from(productMedia).innerJoin(media, eq(media.id, productMedia.mediaId)).where(and(eq(productMedia.productId, products.id), sql`${media.width} >= ${NEW_PHOTO_MIN_WIDTH}`))
  const onlyThumbs = await db
    .update(products)
    .set({ status: 'archived', updatedAt: new Date() })
    .where(and(eq(products.status, 'active'), exists(db.select({ one: sql`1` }).from(productMedia).where(and(eq(productMedia.productId, products.id), exists(thumb(productMedia))))), notExists(wide)))
    .returning({ id: products.id })
  const gone = await db.delete(productMedia).where(exists(db.select({ one: sql`1` }).from(media).where(and(eq(media.id, productMedia.mediaId), lt(media.width, NEW_PHOTO_MIN_WIDTH))))).returning({ mediaId: productMedia.mediaId })
  return { hidden: onlyThumbs.length, ids: [...new Set(gone.map((g) => g.mediaId))] }
}

/**
 * Removes the photos the sync replaced, but only those nothing else still uses (a product, a category, a collection,
 * or a page / global that points at them). Returns the storage folders to delete.
 */
export async function removeReplacedPhotos(db: Executor, replacedFile: string, usedElsewhere: (ids: string[]) => Promise<Set<string>>) {
  const ids = [...new Set((await fs.readFile(replacedFile, 'utf8').catch(() => '')).split('\n').filter(Boolean))]
  const stillUsed = new Set<string>()
  for (let i = 0; i < ids.length; i += 500) {
    const part = ids.slice(i, i + 500)
    for (const r of await db.select({ id: productMedia.mediaId }).from(productMedia).where(inArray(productMedia.mediaId, part))) stillUsed.add(r.id)
    for (const id of await usedElsewhere(part)) stillUsed.add(id)
  }
  const doomed = ids.filter((id) => !stillUsed.has(id))
  const folders: string[] = []
  for (let i = 0; i < doomed.length; i += 500) {
    const part = doomed.slice(i, i + 500)
    for (const r of await db.select({ key: media.storageKey }).from(media).where(and(inArray(media.id, part)))) folders.push(r.key)
    await db.delete(media).where(inArray(media.id, part))
  }
  return { removed: doomed.length, kept: ids.length - doomed.length, folders }
}
