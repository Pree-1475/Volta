import { asc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { filterDefinitionInput } from '@volta/shared'
type FilterDefinitionInput = z.infer<typeof filterDefinitionInput>
import type { Executor } from '../../db/client'
import { filterDefinitions } from '../../db/schema'
import { notFound, rethrowUnique } from '../../lib/http'

export async function listFilters(db: Executor) {
  return db.select().from(filterDefinitions).orderBy(asc(filterDefinitions.sortOrder), asc(filterDefinitions.key))
}

export async function getFilter(db: Executor, key: string) {
  const [row] = await db.select().from(filterDefinitions).where(eq(filterDefinitions.key, key)).limit(1)
  if (!row) throw notFound('Filter')
  return row
}

export async function createFilter(db: Executor, input: FilterDefinitionInput) {
  try {
    const [row] = await db
      .insert(filterDefinitions)
      .values({ key: input.key, title: input.title, options: input.options, sortOrder: input.sortOrder })
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'key', 'A filter with this key already exists')
  }
}

export async function updateFilter(db: Executor, key: string, input: FilterDefinitionInput) {
  await getFilter(db, key)
  const [row] = await db
    .update(filterDefinitions)
    .set({ title: input.title, options: input.options, sortOrder: input.sortOrder })
    .where(eq(filterDefinitions.key, key))
    .returning()
  return row!
}

export async function deleteFilter(db: Executor, key: string) {
  await getFilter(db, key)
  await db.delete(filterDefinitions).where(eq(filterDefinitions.key, key))
}
