import { asc, count, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { categoryInput } from '@volta/shared'
type CategoryInput = z.infer<typeof categoryInput>
import type { Executor } from '../../db/client'
import { categories, products } from '../../db/schema'
import { conflict, notFound, rethrowUnique } from '../../lib/http'

export async function listCategories(db: Executor) {
  return db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name))
}

export async function getCategory(db: Executor, id: string) {
  const [row] = await db.select().from(categories).where(eq(categories.id, id)).limit(1)
  if (!row) throw notFound('Category')
  return row
}

export async function createCategory(db: Executor, input: CategoryInput) {
  try {
    const [row] = await db
      .insert(categories)
      .values({
        slug: input.slug,
        name: input.name,
        featured: input.featured,
        description: input.description,
        imageId: input.imageId,
        status: input.status,
        sortOrder: input.sortOrder,
        optionGroups: input.optionGroups,
        careText: input.careText,
        certificateText: input.certificateText,
      })
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'slug', 'A category with this slug already exists')
  }
}

export async function updateCategory(db: Executor, id: string, input: CategoryInput) {
  await getCategory(db, id)
  try {
    const [row] = await db
      .update(categories)
      .set({
        slug: input.slug,
        name: input.name,
        featured: input.featured,
        description: input.description,
        imageId: input.imageId,
        status: input.status,
        sortOrder: input.sortOrder,
        optionGroups: input.optionGroups,
        careText: input.careText,
        certificateText: input.certificateText,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, id))
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'slug', 'A category with this slug already exists')
  }
}

export async function deleteCategory(db: Executor, id: string) {
  await getCategory(db, id)
  const [{ total }] = await db.select({ total: count() }).from(products).where(eq(products.categoryId, id))
  if (Number(total) > 0) {
    throw conflict('Cannot delete a category that still has products')
  }
  await db.delete(categories).where(eq(categories.id, id))
}
