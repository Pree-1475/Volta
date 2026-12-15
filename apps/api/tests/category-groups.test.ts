import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { categories, products } from '../src/db/schema'
import { startTestApp, type TestApp } from './helpers'

let t: TestApp
beforeAll(async () => { t = await startTestApp({ port: 54350 }); await t.login() })
afterAll(async () => { await t.close() })

type Group = { id: string; name: string; categories: Array<{ id: string; name: string }> }
const read = async () => (await t.admin('GET', '/category-groups')).json() as { groups: Group[]; ungrouped: Array<{ id: string; name: string }> }
const site = async () => (await t.app.inject({ method: 'GET', url: '/api/public/site' })).json() as { categoryGroups: Array<{ slug: string; name: string; categories: Array<{ slug: string; count: number }> }> }

describe('category groups', () => {
  it('lists every category under "All categories" until groups are made', async () => {
    const { groups, ungrouped } = await read()
    expect(groups).toHaveLength(0)
    expect(ungrouped.length).toBeGreaterThan(3)
    const menu = (await site()).categoryGroups
    expect(menu).toHaveLength(1)
    expect(menu[0]!.name).toBe('All categories')
  })

  it('saves groups in order, with categories in order, and the shop menu follows', async () => {
    const { ungrouped } = await read()
    const [a, b, c] = ungrouped
    const res = await t.admin('PUT', '/category-groups', { groups: [{ name: 'Second shelf', categoryIds: [c!.id] }, { name: 'First & best', categoryIds: [b!.id, a!.id] }] })
    expect(res.statusCode).toBe(200)
    const saved = res.json() as Awaited<ReturnType<typeof read>>
    expect(saved.groups.map((g) => g.name)).toEqual(['Second shelf', 'First & best'])
    expect(saved.groups[1]!.categories.map((x) => x.id)).toEqual([b!.id, a!.id])
    expect(saved.ungrouped.some((x) => [a, b, c].some((y) => y!.id === x.id))).toBe(false)

    const menu = (await site()).categoryGroups
    expect(menu.map((g) => g.name).slice(0, 2)).toEqual(['Second shelf', 'First & best'])
    expect(menu[1]!.slug).toBe('first-and-best')
    expect(menu.at(-1)!.name).toBe('More')
    expect(menu[0]!.categories.every((x) => x.count > 0)).toBe(true)
  })

  it('keeps a group address when it is renamed, and puts the categories of a deleted group under More', async () => {
    const before = (await read()).groups
    const kept = before[1]!
    const res = await t.admin('PUT', '/category-groups', { groups: [{ id: kept.id, name: 'Best of all', categoryIds: kept.categories.map((x) => x.id) }] })
    expect(res.statusCode).toBe(200)
    const menu = (await site()).categoryGroups
    expect(menu.find((g) => g.name === 'Best of all')!.slug).toBe('first-and-best')
    expect(menu.some((g) => g.name === 'Second shelf')).toBe(false)
    expect((await read()).ungrouped.some((x) => x.id === before[0]!.categories[0]!.id)).toBe(true)
  })

  it('refuses a category in two groups, duplicate names and unknown categories', async () => {
    const { groups } = await read()
    const id = groups[0]!.categories[0]!.id
    expect((await t.admin('PUT', '/category-groups', { groups: [{ name: 'A', categoryIds: [id] }, { name: 'B', categoryIds: [id] }] })).statusCode).toBe(400)
    expect((await t.admin('PUT', '/category-groups', { groups: [{ name: 'Same', categoryIds: [] }, { name: ' same ', categoryIds: [] }] })).statusCode).toBe(400)
    expect((await t.admin('PUT', '/category-groups', { groups: [{ name: 'A', categoryIds: ['6f1f2c0e-0000-4000-8000-000000000000'] }] })).statusCode).toBe(400)
    expect((await t.admin('PUT', '/category-groups', { groups: [{ name: ' ', categoryIds: [] }] })).statusCode).toBe(400)
  })

  it('leaves a category with no pieces on sale out of the shop menu', async () => {
    const [cat] = await t.db.select().from(categories).limit(1)
    await t.db.update(products).set({ status: 'archived' }).where(eq(products.categoryId, cat!.id))
    const names = (await site()).categoryGroups.flatMap((g) => g.categories.map((x) => x.slug))
    expect(names).not.toContain(cat!.slug)
  })
})
