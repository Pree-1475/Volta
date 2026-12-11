import { eq } from 'drizzle-orm'
import { globalSchemas, siteSettings, type GlobalKey } from '@volta/shared'
import type { Executor } from '../../db/client'
import { globals } from '../../db/schema'
import { badRequest, notFound } from '../../lib/http'

const GLOBAL_KEYS = ['header', 'announcement', 'trust', 'footer'] as const

export function isGlobalKey(key: string): key is GlobalKey {
  return (GLOBAL_KEYS as readonly string[]).includes(key)
}

export async function listGlobals(db: Executor) {
  const rows = await db.select().from(globals)
  const map = new Map(rows.map((r) => [r.key, r]))
  return GLOBAL_KEYS.map((key) => {
    const row = map.get(key)
    return {
      key,
      published: row?.published ?? null,
      draft: row?.draft ?? null,
      hasDraft: row?.draft !== null && row?.draft !== undefined,
      updatedAt: row?.updatedAt ?? null,
    }
  })
}

export async function saveGlobalDraft(db: Executor, key: GlobalKey, body: unknown) {
  const parsed = globalSchemas[key].parse(body)
  const [existing] = await db.select().from(globals).where(eq(globals.key, key)).limit(1)
  if (!existing) {
    const [row] = await db.insert(globals).values({ key, published: parsed, draft: parsed }).returning()
    return row!
  }
  const [row] = await db.update(globals).set({ draft: parsed, updatedAt: new Date() }).where(eq(globals.key, key)).returning()
  return row!
}

export async function publishGlobal(db: Executor, key: GlobalKey) {
  const [existing] = await db.select().from(globals).where(eq(globals.key, key)).limit(1)
  if (!existing) throw notFound('Global')
  if (existing.draft === null || existing.draft === undefined) {
    throw badRequest('No draft to publish')
  }
  const parsed = globalSchemas[key].parse(existing.draft)
  const [row] = await db
    .update(globals)
    .set({ published: parsed, draft: null, updatedAt: new Date() })
    .where(eq(globals.key, key))
    .returning()
  return row!
}

export async function discardGlobalDraft(db: Executor, key: GlobalKey) {
  const [existing] = await db.select().from(globals).where(eq(globals.key, key)).limit(1)
  if (!existing) throw notFound('Global')
  const [row] = await db.update(globals).set({ draft: null, updatedAt: new Date() }).where(eq(globals.key, key)).returning()
  return row!
}

export async function getSettings(db: Executor) {
  const [row] = await db.select().from(globals).where(eq(globals.key, 'settings')).limit(1)
  if (!row) return siteSettings.parse({})
  return siteSettings.parse(row.published)
}

export async function updateSettings(db: Executor, body: unknown) {
  const parsed = siteSettings.parse(body)
  const [existing] = await db.select().from(globals).where(eq(globals.key, 'settings')).limit(1)
  if (!existing) {
    await db.insert(globals).values({ key: 'settings', published: parsed, draft: null })
  } else {
    await db.update(globals).set({ published: parsed, draft: null, updatedAt: new Date() }).where(eq(globals.key, 'settings'))
  }
  return parsed
}
