import { asc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { redirectInput } from '@volta/shared'
type RedirectInput = z.infer<typeof redirectInput>
import type { Executor } from '../../db/client'
import { redirects } from '../../db/schema'
import { badRequest, notFound, rethrowUnique } from '../../lib/http'

export async function listRedirects(db: Executor) {
  return db.select().from(redirects).orderBy(asc(redirects.fromPath))
}

async function assertNoLoop(db: Executor, fromPath: string, toPath: string, excludeId?: string) {
  if (fromPath === toPath) {
    throw badRequest('Redirect cannot point to itself')
  }
  const all = await db.select().from(redirects)
  const map = new Map<string, string>()
  for (const r of all) {
    if (r.id !== excludeId) map.set(r.fromPath, r.toPath)
  }
  map.set(fromPath, toPath)

  let cur: string | undefined = toPath
  const seen = new Set<string>([fromPath])
  while (cur) {
    if (seen.has(cur)) throw badRequest('Redirect would create a loop')
    seen.add(cur)
    cur = map.get(cur)
  }
}

export async function createRedirect(db: Executor, input: RedirectInput) {
  await assertNoLoop(db, input.fromPath, input.toPath)
  try {
    const [row] = await db
      .insert(redirects)
      .values({ fromPath: input.fromPath, toPath: input.toPath, statusCode: input.statusCode })
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'fromPath', 'A redirect from this path already exists')
  }
}

export async function updateRedirect(db: Executor, id: string, input: RedirectInput) {
  const [existing] = await db.select().from(redirects).where(eq(redirects.id, id)).limit(1)
  if (!existing) throw notFound('Redirect')
  await assertNoLoop(db, input.fromPath, input.toPath, id)
  try {
    const [row] = await db
      .update(redirects)
      .set({ fromPath: input.fromPath, toPath: input.toPath, statusCode: input.statusCode })
      .where(eq(redirects.id, id))
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'fromPath', 'A redirect from this path already exists')
  }
}

export async function deleteRedirect(db: Executor, id: string) {
  const [existing] = await db.select().from(redirects).where(eq(redirects.id, id)).limit(1)
  if (!existing) throw notFound('Redirect')
  await db.delete(redirects).where(eq(redirects.id, id))
}
