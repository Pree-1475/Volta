import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import sharp from 'sharp'
import type { ResolvedImage } from '@volta/shared'
import type { Executor } from '../../db/client'
import { categories, collections, globals, media, pages, pageVersions, productMedia, type MediaVariant } from '../../db/schema'
import { badRequest, conflict, notFound } from '../../lib/http'
import { likePattern } from '../../lib/sql'
import type { Storage } from '../../lib/storage'

const ALLOWED = new Set(['jpeg', 'png', 'webp', 'avif'])
const WIDTHS = [400, 800, 1200, 1800]
const MAX_WIDTH = 2400
type MediaRow = typeof media.$inferSelect

export interface MediaDto { id: string; filename: string; width: number; height: number; bytes: number; altDefault: string; thumbUrl: string; url: string; createdAt: Date }

/** Refuse images that would need more memory to decode than a small server has (a "decompression bomb"). */
const DECODE_LIMITS = { limitInputPixels: 60_000_000 }

/** Stores the original plus resized WebP variants, and records the result. */
export async function uploadImage(db: Executor, storage: Storage, file: { buffer: Buffer; filename: string }, uploadedBy: string | null) {
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>['metadata']>>
  try {
    meta = await sharp(file.buffer, DECODE_LIMITS).metadata()
  } catch {
    throw badRequest('That file is not a readable image')
  }
  if (!meta.format || !ALLOWED.has(meta.format) || !meta.width || !meta.height) throw badRequest('Upload a JPEG, PNG, WebP or AVIF image')

  // Orientation is baked in so every variant displays upright.
  const oriented = sharp(file.buffer, DECODE_LIMITS).rotate()
  const rotated = (meta.orientation ?? 1) >= 5
  const width = rotated ? meta.height : meta.width
  const height = rotated ? meta.width : meta.height

  const storageKey = `m/${crypto.randomUUID()}`
  const targets = [...new Set([...WIDTHS.filter((w) => w < width), Math.min(width, MAX_WIDTH)])].sort((a, b) => a - b)
  const variants: MediaVariant[] = []
  for (const w of targets) {
    const body = await oriented.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
    const key = `${storageKey}/w${w}.webp`
    await storage.put(key, body, 'image/webp')
    variants.push({ width: w, key })
  }
  const ext = meta.format === 'jpeg' ? 'jpg' : meta.format
  await storage.put(`${storageKey}/original.${ext}`, file.buffer, `image/${meta.format}`)

  const alt = file.filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
  const [row] = await db
    .insert(media)
    .values({ storageKey, filename: file.filename, mime: `image/${meta.format}`, width, height, bytes: file.buffer.length, altDefault: alt, variants, uploadedBy })
    .returning()
  return row!
}

export const toDto = (storage: Storage, m: MediaRow): MediaDto => {
  const sorted = [...m.variants].sort((a, b) => a.width - b.width)
  const thumb = sorted[0] ?? { key: '' }
  const large = [...sorted].reverse().find((v) => v.width <= 1200) ?? sorted[sorted.length - 1] ?? { key: '' }
  return { id: m.id, filename: m.filename, width: m.width, height: m.height, bytes: m.bytes, altDefault: m.altDefault, thumbUrl: storage.urlFor(thumb.key), url: storage.urlFor(large.key), createdAt: m.createdAt }
}

export async function listMedia(db: Executor, q: { search?: string; ids?: string[]; limit: number; offset: number }) {
  const bySearch = q.search ? or(ilike(media.filename, likePattern(q.search)), ilike(media.altDefault, likePattern(q.search))) : undefined
  const where = q.ids ? and(bySearch, inArray(media.id, q.ids)) : bySearch
  const [rows, [count]] = await Promise.all([
    db.select().from(media).where(where).orderBy(desc(media.createdAt)).limit(q.limit).offset(q.offset),
    db.select({ n: sql<number>`count(*)::int` }).from(media).where(where),
  ])
  return { rows, total: count?.n ?? 0 }
}

/** A public image object (responsive srcset) for a media row. */
export function toResolvedImage(storage: Storage, m: MediaRow, alt: string): ResolvedImage {
  const sorted = [...m.variants].sort((a, b) => a.width - b.width)
  const src = sorted.find((v) => v.width >= 800) ?? sorted[sorted.length - 1]!
  return {
    src: storage.urlFor(src.key),
    srcSet: sorted.map((v) => `${storage.urlFor(v.key)} ${v.width}w`).join(', '),
    width: m.width,
    height: m.height,
    alt: alt || m.altDefault,
  }
}

/** Loads media rows once for many ids. Use with `toResolvedImage`. */
export async function loadMedia(db: Executor, ids: Iterable<string | null | undefined>) {
  const unique = [...new Set([...ids].filter((x): x is string => !!x))]
  const map = new Map<string, MediaRow>()
  if (unique.length === 0) return map
  for (const row of await db.select().from(media).where(inArray(media.id, unique))) map.set(row.id, row)
  return map
}

/** Replaces every `{ mediaId, alt }` object found anywhere inside `value` with a public image (or null). */
export function resolveImageRefs<T>(value: T, rows: Map<string, MediaRow>, storage: Storage): unknown {
  if (Array.isArray(value)) return value.map((v) => resolveImageRefs(v, rows, storage))
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    if ('mediaId' in obj && Object.keys(obj).every((k) => k === 'mediaId' || k === 'alt')) {
      const row = typeof obj.mediaId === 'string' ? rows.get(obj.mediaId) : undefined
      return row ? toResolvedImage(storage, row, String(obj.alt ?? '')) : null
    }
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, resolveImageRefs(v, rows, storage)]))
  }
  return value
}

/** Collects every media id mentioned in a JSON tree. */
export function collectMediaIds(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => collectMediaIds(v, out))
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'mediaId' && typeof v === 'string') out.add(v)
      else collectMediaIds(v, out)
    }
  }
  return out
}

/** Names of the places still using an image, so deleting it cannot silently break the site. */
export async function findUsages(db: Executor, mediaId: string): Promise<string[]> {
  const usages: string[] = []
  const [p] = await db.select({ n: sql<number>`count(*)::int` }).from(productMedia).where(eq(productMedia.mediaId, mediaId))
  if (p?.n) usages.push(`${p.n} product photo${p.n > 1 ? 's' : ''}`)
  const [c] = await db.select({ n: sql<number>`count(*)::int` }).from(categories).where(eq(categories.imageId, mediaId))
  if (c?.n) usages.push('a category image')
  const [col] = await db.select({ n: sql<number>`count(*)::int` }).from(collections).where(eq(collections.heroMediaId, mediaId))
  if (col?.n) usages.push('a collection banner')
  const like = `%${mediaId}%`
  const [pg] = await db.select({ n: sql<number>`count(*)::int` }).from(pages).where(or(sql`${pages.draftBlocks}::text like ${like}`, sql`${pages.seo}::text like ${like}`))
  const [pv] = await db.select({ n: sql<number>`count(*)::int` }).from(pageVersions).where(sql`${pageVersions.blocks}::text like ${like}`)
  if (pg?.n || pv?.n) usages.push('page content')
  const [g] = await db.select({ n: sql<number>`count(*)::int` }).from(globals).where(or(sql`${globals.published}::text like ${like}`, sql`${globals.draft}::text like ${like}`))
  if (g?.n) usages.push('site settings')
  return usages
}

export async function deleteMedia(db: Executor, storage: Storage, id: string) {
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1)
  if (!row) throw notFound('Image')
  const used = await findUsages(db, id)
  if (used.length) throw conflict(`This image is in use (${used.join(', ')}). Replace it there first.`)
  await db.delete(media).where(eq(media.id, id))
  await storage.removePrefix(row.storageKey)
  return row
}
