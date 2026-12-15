import { asc, eq, sql } from 'drizzle-orm'
import type { Executor } from '../../db/client'
import { categories, categoryGroups } from '../../db/schema'
import { badRequest } from '../../lib/http'

export const MAX_GROUPS = 20

interface GroupInput { id?: string; name: string; categoryIds: string[] }

const slugOf = (name: string) => name.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'group'

/** The shelves in order with their categories in order, then the categories that are on no shelf. */
export async function getGroups(db: Executor) {
  const [groups, cats] = await Promise.all([
    db.select().from(categoryGroups).orderBy(asc(categoryGroups.sortOrder), asc(categoryGroups.name)),
    db.select({ id: categories.id, name: categories.name, status: categories.status, groupId: categories.groupId }).from(categories).orderBy(asc(categories.groupOrder), asc(categories.name)),
  ])
  const brief = ({ id, name, status }: (typeof cats)[number]) => ({ id, name, status })
  return {
    groups: groups.map((g) => ({ id: g.id, name: g.name, categories: cats.filter((c) => c.groupId === g.id).map(brief) })),
    ungrouped: cats.filter((c) => !c.groupId).map(brief),
  }
}

/**
 * Replaces the whole arrangement. A shelf's position in the list is its order, and a category's position inside it
 * is its order there. A category left out of every shelf goes back to "More". Shelves left out are deleted.
 */
export async function setGroups(db: Executor, input: { groups: GroupInput[] }) {
  const names = input.groups.map((g) => g.name.trim().toLowerCase())
  if (new Set(names).size !== names.length) throw badRequest('Two groups have the same name')
  const placed = input.groups.flatMap((g) => g.categoryIds)
  if (new Set(placed).size !== placed.length) throw badRequest('A category can only be in one group')

  await db.transaction(async (tx) => {
    const [existing, known] = await Promise.all([tx.select().from(categoryGroups), tx.select({ id: categories.id }).from(categories)])
    const knownIds = new Set(known.map((c) => c.id))
    if (placed.some((id) => !knownIds.has(id))) throw badRequest('Some of the chosen categories no longer exist')
    const byId = new Map(existing.map((g) => [g.id, g]))
    if (input.groups.some((g) => g.id && !byId.has(g.id))) throw badRequest('A group was deleted by someone else. Reload and try again.')

    const keep = new Set(input.groups.flatMap((g) => (g.id ? [g.id] : [])))
    for (const g of existing) if (!keep.has(g.id)) await tx.delete(categoryGroups).where(eq(categoryGroups.id, g.id))
    await tx.update(categories).set({ groupId: null, groupOrder: 0 }).where(sql`${categories.groupId} is not null`)

    const taken = new Set(existing.filter((g) => keep.has(g.id)).map((g) => g.slug))
    const rows: Array<{ id: string; groupId: string; order: number }> = []
    for (const [position, g] of input.groups.entries()) {
      let groupId = g.id
      if (groupId) {
        await tx.update(categoryGroups).set({ name: g.name.trim(), sortOrder: position, updatedAt: new Date() }).where(eq(categoryGroups.id, groupId))
      } else {
        // The address is made once, from the first name, and stays put when the group is renamed so links keep working.
        let slug = slugOf(g.name)
        for (let n = 2; taken.has(slug); n += 1) slug = `${slugOf(g.name)}-${n}`
        taken.add(slug)
        const [row] = await tx.insert(categoryGroups).values({ name: g.name.trim(), slug, sortOrder: position }).returning({ id: categoryGroups.id })
        groupId = row!.id
      }
      g.categoryIds.forEach((id, order) => rows.push({ id, groupId: groupId!, order }))
    }
    if (rows.length) {
      const values = sql.join(rows.map((r) => sql`(${r.id}::uuid, ${r.groupId}::uuid, ${r.order}::int)`), sql`, `)
      await tx.execute(sql`update categories set group_id = v.group_id, group_order = v.group_order from (values ${values}) as v(id, group_id, group_order) where categories.id = v.id`)
    }
  })
}
