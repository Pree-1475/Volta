import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import { eq, inArray, sql } from 'drizzle-orm'
import { collections, globals, pages, products } from '../src/db/schema'
import { resolveBlocks } from '../src/lib/resolve-blocks'
import { startTestApp, type TestApp } from './helpers'

let t: TestApp
beforeAll(async () => { t = await startTestApp({ port: 54344 }); await t.login() })
afterAll(async () => { await t.close() })

type Item = { slug: string; price: number; category: { slug: string } }
const list = async (query = '') => {
  const res = await t.app.inject({ method: 'GET', url: `/api/public/products${query}` })
  return { status: res.statusCode, body: res.json() as { items: Item[]; total: number } }
}
const slugs = (items: Item[]) => items.map((i) => i.slug)

describe('public product listing (the server filters, sorts and pages)', () => {
  it('pages through the whole catalogue without repeats', async () => {
    const all = await list('?limit=200')
    const seen: string[] = []
    for (let offset = 0; offset < all.body.total; offset += 5) seen.push(...slugs((await list(`?limit=5&offset=${offset}`)).body.items))
    expect(seen).toHaveLength(all.body.total)
    expect(new Set(seen).size).toBe(all.body.total)
  })

  it('sorts by price in the database', async () => {
    const asc = (await list('?sort=price-asc&limit=200')).body.items.map((i) => i.price)
    expect(asc).toEqual([...asc].sort((a, b) => a - b))
    const desc = (await list('?sort=price-desc&limit=200')).body.items.map((i) => i.price)
    expect(desc).toEqual([...desc].sort((a, b) => b - a))
  })

  it('filters by one or several categories', async () => {
    const rings = (await list('?category=rings&limit=200')).body
    expect(rings.items.every((i) => i.category.slug === 'rings')).toBe(true)
    const both = (await list('?category=rings,necklaces&limit=200')).body
    expect(new Set(both.items.map((i) => i.category.slug))).toEqual(new Set(['rings', 'necklaces']))
    expect((await list('?category=nope')).body.total).toBe(0)
  })

  it('treats featured=false as false, and lists starred products first', async () => {
    await t.db.update(products).set({ featured: true }).where(inArray(products.slug, ['classic-band-ring', 'pearl-drop-necklace']))
    const starred = await list('?featured=true')
    expect(new Set(slugs(starred.body.items))).toEqual(new Set(['classic-band-ring', 'pearl-drop-necklace']))
    const unstarred = await list('?featured=false&limit=200')
    expect(slugs(unstarred.body.items)).not.toContain('classic-band-ring')
    expect(unstarred.body.total + starred.body.total).toBe((await list('?limit=1')).body.total)
    expect(new Set(slugs((await list('?limit=2')).body.items))).toEqual(new Set(['classic-band-ring', 'pearl-drop-necklace']))
    expect((await list('?featured=maybe')).status).toBe(400)
  })

  it('filters by attribute values, and rejects malformed filters', async () => {
    await t.db.update(products).set({ attributes: { testkey: ['Alpha'] } }).where(eq(products.slug, 'vesenti-twist-ring'))
    const filter = (f: object) => list(`?filters=${encodeURIComponent(JSON.stringify(f))}`)
    expect(slugs((await filter({ testkey: ['Alpha', 'Beta'] })).body.items)).toEqual(['vesenti-twist-ring'])
    expect((await filter({ testkey: ['Beta'] })).body.total).toBe(0)
    expect((await filter({ testkey: ['Alpha'], colour: ['No such colour'] })).body.total).toBe(0) // different keys must all match
    expect((await list('?filters=not-json')).status).toBe(400)
    expect((await filter({ 'BAD KEY': ['x'] })).status).toBe(400)
  })

  it('searches literally: % and _ are not wildcards', async () => {
    expect((await list('?q=twist')).body.items.map((i) => i.slug)).toContain('vesenti-twist-ring')
    expect((await list(`?q=${encodeURIComponent('%')}`)).body.total).toBe(0)
    expect((await list(`?q=${encodeURIComponent('_____')}`)).body.total).toBe(0)
  })

  it('lists a hand-picked collection in the order the owner set', async () => {
    const category = (await t.admin('GET', '/categories')).json().items[0].id
    const ids = (await t.admin('GET', '/products?limit=200')).json().items.filter((p: { category: { id: string } }) => p.category.id === category).slice(0, 3).map((p: { id: string }) => p.id).reverse()
    const created = await t.admin('POST', '/collections', { slug: 'my-picks', title: 'My picks', type: 'manual', productIds: ids, status: 'active' })
    expect(created.statusCode).toBe(201)
    const got = await list('?collection=my-picks')
    expect(got.body.total).toBe(3)
    expect(got.body.items.map((i) => (i as unknown as { id: string }).id)).toEqual(ids)
  })

  it('lists a rule-based collection from its rule', async () => {
    const res = await t.admin('POST', '/collections', { slug: 'cheap-rings', title: 'Cheap rings', type: 'smart', rule: { categorySlugs: ['rings'], maxPrice: 900 }, status: 'active' })
    expect(res.statusCode).toBe(201)
    const got = (await list('?collection=cheap-rings&limit=200')).body
    expect(got.total).toBeGreaterThan(0)
    expect(got.items.every((i) => i.category.slug === 'rings' && i.price <= 900)).toBe(true)
  })

  it('lets a home-page carousel show the featured products', async () => {
    const [block] = await resolveBlocks(t.db, t.app.storage, [{ id: 'c', type: 'product_carousel', visible: true, props: { sourceType: 'featured', limit: 12, heading: 'Featured' } }] as never)
    expect(new Set((block!.data as { products: Item[] }).products.map((p) => p.slug))).toEqual(new Set(['classic-band-ring', 'pearl-drop-necklace']))
  })
})

describe('admin product list and bulk actions', () => {
  it('finds products by id, and stars them in bulk', async () => {
    const some = (await t.admin('GET', '/products?limit=3')).json().items as Array<{ id: string }>
    const ids = some.map((p) => p.id)
    const found = (await t.admin('GET', `/products?ids=${ids.join(',')}`)).json()
    expect(found.total).toBe(3)
    const res = await t.admin('POST', '/products/bulk', { ids, featured: true })
    expect(res.json()).toEqual({ updated: 3 })
    expect((await t.admin('GET', '/products?featured=true&limit=200')).json().items.map((p: { id: string }) => p.id)).toEqual(expect.arrayContaining(ids))
    expect((await t.admin('POST', '/products/bulk', { ids })).statusCode).toBe(400)
  })

  it('exports every product, and a re-import of the export is understood even with commas in names', async () => {
    const total = (await t.admin('GET', '/products?limit=1')).json().total
    const first = (await t.admin('GET', '/products?limit=1')).json().items[0]
    await t.admin('PUT', `/products/${first.id}`, { ...(await t.admin('GET', `/products/${first.id}`)).json(), name: 'Gold ring, "classic", size 7' })
    const csv = (await t.admin('GET', '/products/export')).body
    expect(csv.split('\n')).toHaveLength(total + 1)
    const dry = (await t.admin('POST', '/products/import', { csv, dryRun: true })).json()
    expect(dry.results.every((r: { action: string }) => r.action === 'update')).toBe(true)
  })
})

describe('data migration 0002', () => {
  it('clears the guessed "Brass / Alloy" material and nothing else', async () => {
    await t.db.update(products).set({ material: 'Brass / Alloy', attributes: { material: ['Brass / Alloy'], colour: ['Red'] } }).where(eq(products.slug, 'heart-pendant-necklace'))
    await t.db.update(products).set({ material: 'Brass / Alloy', attributes: { material: ['Brass / Alloy'] } }).where(eq(products.slug, 'durga-silver-idol'))
    const before = (await t.db.select({ material: products.material }).from(products).where(eq(products.slug, 'petal-cocktail-ring')))[0]!.material
    await t.db.execute(sql.raw(fs.readFileSync(new URL('../drizzle/0002_clear_guessed_material.sql', import.meta.url), 'utf8')))
    const [a] = await t.db.select().from(products).where(eq(products.slug, 'heart-pendant-necklace'))
    expect(a!.material).toBe('')
    expect(a!.attributes).toEqual({ colour: ['Red'] }) // other values survive
    const [b] = await t.db.select().from(products).where(eq(products.slug, 'durga-silver-idol'))
    expect(b!.attributes).toEqual({})
    expect((await t.db.select({ material: products.material }).from(products).where(eq(products.slug, 'petal-cocktail-ring')))[0]!.material).toBe(before)
  })
})

describe('data migration 0003', () => {
  it('drops "Secure Payments", makes the hallmark promise silver-only, and unstars products', async () => {
    const old = { items: [
      { icon: 'truck', title: 'Free Shipping', text: 'Across India' },
      { icon: 'shield', title: 'Secure Payments', text: 'x' },
      { icon: 'hallmark', title: 'BIS Hallmarked Silver', text: 'y' },
    ] }
    await t.db.update(globals).set({ published: old, draft: old }).where(eq(globals.key, 'trust'))
    await t.db.update(products).set({ featured: true }).where(eq(products.slug, 'vesenti-twist-ring'))
    await t.db.execute(sql.raw(fs.readFileSync(new URL('../drizzle/0003_honest_storefront_defaults.sql', import.meta.url), 'utf8').replaceAll('--> statement-breakpoint', '')))
    for (const column of ['published', 'draft'] as const) {
      const [row] = await t.db.select().from(globals).where(eq(globals.key, 'trust'))
      const items = (row![column] as { items: Array<{ title: string; silverOnly?: boolean }> }).items
      expect(items.map((i) => i.title)).toEqual(['Free Shipping', 'BIS Hallmarked Silver'])
      expect(items.map((i) => i.silverOnly)).toEqual([undefined, true])
    }
    expect((await list('?featured=true')).body.total).toBe(0)
  })
})

describe('what visitors see', () => {
  it('never publishes placeholder contact details, but does publish real ones', async () => {
    const settings = (await t.admin('GET', '/settings')).json()
    const site = async () => (await t.app.inject({ method: 'GET', url: '/api/public/site' })).json().settings.contact
    expect(settings.contact.phone).toBe('+91 98765 43210') // still the starter placeholder in the admin
    expect(await site()).toMatchObject({ phone: '', whatsapp: '', email: '' })
    await t.admin('PUT', '/settings', { ...settings, contact: { ...settings.contact, phone: '+91 90000 11111' } })
    expect(await site()).toMatchObject({ phone: '+91 90000 11111', whatsapp: '', email: '' })
  })

  it('suggests other categories to complete the look and the same category as alternatives, near the price', async () => {
    const res = (await t.app.inject({ method: 'GET', url: '/api/public/products/classic-band-ring/related' })).json() as { lookWith: Item[]; youMayLike: Item[] }
    expect(res.lookWith).toHaveLength(4)
    expect(res.youMayLike).toHaveLength(4)
    expect(res.lookWith.every((i) => i.category.slug !== 'rings')).toBe(true)
    expect(res.youMayLike.map((i) => i.slug)).not.toContain('classic-band-ring')
    // The ring costs Rs 499: the first suggestions are the closest prices, not the dearest.
    const gaps = res.lookWith.map((i) => Math.abs(i.price - 499))
    expect(gaps).toEqual([...gaps].sort((a, b) => a - b))
  })
})

describe('data migration 0004', () => {
  it('clears cut-off materials and their filter value, keeps whole ones and unrelated ones', async () => {
    const rows = await t.db.select().from(products).limit(4)
    const [cut, whole, other, withAttr] = rows
    await t.db.update(products).set({ material: 'Copp' }).where(eq(products.id, cut!.id))
    await t.db.update(products).set({ material: 'Copper Alloy' }).where(eq(products.id, whole!.id))
    await t.db.update(products).set({ material: 'Brass' }).where(eq(products.id, other!.id))
    await t.db.update(products).set({ material: '92.5 Silve', attributes: { material: ['92.5 Silve'], style: ['Temple'] } }).where(eq(products.id, withAttr!.id))
    await t.db.execute(sql.raw(fs.readFileSync(new URL('../drizzle/0004_clear_cut_off_material.sql', import.meta.url), 'utf8')))
    const read = async (id: string) => (await t.db.select().from(products).where(eq(products.id, id)))[0]!
    expect((await read(cut!.id)).material).toBe('')
    expect((await read(whole!.id)).material).toBe('Copper Alloy')
    expect((await read(other!.id)).material).toBe('Brass')
    const cleaned = await read(withAttr!.id)
    expect(cleaned.material).toBe('')
    expect(cleaned.attributes).toEqual({ style: ['Temple'] })
  })
})

describe('featured picks', () => {
  it('saves products and categories in order, and everything that shows them follows that order', async () => {
    const some = (await t.admin('GET', '/products?limit=3')).json().items as Array<{ id: string; slug: string }>
    const cats = (await t.admin('GET', '/categories')).json().items as Array<{ id: string; slug: string }>
    const order = [some[2]!, some[0]!]
    const saved = await t.admin('PUT', '/featured', { productIds: order.map((p) => p.id), categoryIds: [cats[1]!.id, cats[0]!.id] })
    expect(saved.statusCode).toBe(200)
    expect(saved.json().products.map((p: { id: string }) => p.id)).toEqual(order.map((p) => p.id))
    expect(saved.json().categories.map((x: { id: string }) => x.id)).toEqual([cats[1]!.id, cats[0]!.id])

    expect(slugs((await list('?sort=featured&limit=2')).body.items)).toEqual(order.map((p) => p.slug))
    const [grid] = await resolveBlocks(t.db, t.app.storage, [{ id: 'g', type: 'category_grid', visible: true, props: { source: 'featured', items: [] } }] as never)
    const cards = (grid!.data as { items: Array<{ link: string; image: { src: string } }> }).items
    expect(cards.map((c) => c.link)).toEqual([`/collections/${cats[1]!.slug}`, `/collections/${cats[0]!.slug}`])
    expect(cards.every((c) => !!c.image.src)).toBe(true)

    // Saving a shorter list un-features the rest.
    await t.admin('PUT', '/featured', { productIds: [order[0]!.id], categoryIds: [] })
    expect((await list('?featured=true')).body.total).toBe(1)
    expect((await t.admin('PUT', '/featured', { productIds: ['00000000-0000-4000-8000-000000000000'], categoryIds: [] })).statusCode).toBe(400)
  })

  it('lets the shop page hold the featured rows, and a hand-built grid still needs cards', async () => {
    const { validateBlocks } = await import('@volta/shared')
    const featuredRows = [
      { id: 'a', type: 'category_grid', visible: true, props: { eyebrow: '', heading: 'Shop by category', source: 'featured', items: [] } },
      { id: 'b', type: 'product_carousel', visible: true, props: { heading: 'Featured pieces', sourceType: 'featured', limit: 12 } },
    ]
    expect(validateBlocks(featuredRows as never, 'collection')).toEqual([])
    const empty = [{ id: 'a', type: 'category_grid', visible: true, props: { source: 'manual', items: [] } }]
    expect(validateBlocks(empty as never, 'home').length).toBeGreaterThan(0)
  })
})

describe('data migration 0007', () => {
  it('rebrands stored Volta copy, collections and slugs to Vesenti', async () => {
    await t.db.update(globals).set({ published: { wordmark: 'VOLTA', links: [] } }).where(eq(globals.key, 'header'))
    await t.db.update(pages).set({ title: 'About Volta' }).where(eq(pages.slug, 'about'))
    await t.db.insert(collections).values({ slug: 'volta-s-collection', title: "Volta's Collection", description: "Volta's Collection — handcrafted.", type: 'manual', status: 'active' })
    await t.db.execute(sql.raw(fs.readFileSync(new URL('../drizzle/0007_rename_to_vesenti.sql', import.meta.url), 'utf8').replaceAll('--> statement-breakpoint', '')))
    const [hdr] = await t.db.select().from(globals).where(eq(globals.key, 'header'))
    expect((hdr!.published as { wordmark: string }).wordmark).toBe('VESENTI')
    const [about] = await t.db.select().from(pages).where(eq(pages.slug, 'about'))
    expect(about!.title).toBe('About Vesenti')
    const [col] = await t.db.select().from(collections).where(eq(collections.slug, 'vesenti-s-collection'))
    expect(col!.title).toBe("Vesenti's Collection")
  })
})
