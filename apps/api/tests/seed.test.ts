import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { globalSchemas, siteSettings, validateBlocks, type Block } from '@volta/shared'
import { globals, pages, pageVersions } from '../src/db/schema'
import { startTestApp, type TestApp } from './helpers'

let t: TestApp
beforeAll(async () => { t = await startTestApp({ port: 54341 }) })
afterAll(async () => { await t.close() })

const get = async (url: string) => (await t.app.inject({ method: 'GET', url: `/api/public${url}` })).json()

describe('seeded content', () => {
  it('has pages and versions that pass the shared block schemas', async () => {
    const rows = await t.db.select().from(pages)
    expect(rows.map((p) => p.slug).sort()).toEqual(['about', 'collections', 'contact', 'home'])
    for (const p of rows) expect(validateBlocks(p.draftBlocks as Block[], p.template), p.slug).toEqual([])
    const byId = new Map(rows.map((p) => [p.id, p.template]))
    for (const v of await t.db.select().from(pageVersions)) expect(validateBlocks(v.blocks as Block[], byId.get(v.pageId)!), `v${v.number}`).toEqual([])
  })

  it('has globals that pass their schemas', async () => {
    for (const g of await t.db.select().from(globals)) {
      const schema = g.key === 'settings' ? siteSettings : globalSchemas[g.key as keyof typeof globalSchemas]
      expect(schema.safeParse(g.published).success, g.key).toBe(true)
    }
  })

  it('invents no data: no discounts, ratings or reviews', async () => {
    const { items } = await get('/products?limit=200')
    expect(items).toHaveLength(19)
    for (const p of items) {
      expect(p.compareAt, p.slug).toBeNull()
      expect(p.rating, p.slug).toBeNull()
    }
    const home = await get('/pages/home')
    expect(home.blocks.some((b: { type: string }) => b.type === 'reviews')).toBe(false)
  })
})

describe('public API', () => {
  it('resolves blocks with images and live catalogue data', async () => {
    const { blocks } = await get('/pages/home')
    const byType = Object.fromEntries(blocks.map((b: { type: string }) => [b.type, b]))
    expect(byType.hero_panels.props.panels[0].images[0].src).toMatch(/^\/media\//)
    expect(byType.product_carousel.data.products.length).toBeGreaterThan(0)
    expect(byType.idols_feature.data.featured.name).toBeTruthy()
    const showcase = byType.collection_showcase.data.collections[0]
    expect(showcase.products.length).toBeGreaterThan(0)
    expect(showcase.tabs.map((x: { slug: string }) => x.slug)).toContain('rings')
  })

  it('filters products by collection and lists idols with a "from" price', async () => {
    const col = await get('/products?collection=new-arrivals')
    expect(col.items.length).toBeGreaterThan(0)
    expect(col.items.length).toBeLessThan(19)
    const idol = await get('/products/ganesha-silver-idol')
    expect(idol.priceFrom).toBe(true)
    expect(idol.price).toBe(Math.min(...idol.variants.map((v: { price: number }) => v.price)))
  })

  it('only shows live content', async () => {
    expect((await t.app.inject({ method: 'GET', url: '/api/public/pages/about' })).statusCode).toBe(404) // seeded unpublished
    expect((await t.app.inject({ method: 'GET', url: '/api/public/products/nope' })).statusCode).toBe(404)
  })

  it('checks pincodes and stores subscribers once', async () => {
    const pin = await t.app.inject({ method: 'POST', url: '/api/public/pincode-check', payload: { pincode: '400001' } })
    expect(pin.json()).toMatchObject({ serviceable: true, etaMinDays: 3 })
    expect((await t.app.inject({ method: 'POST', url: '/api/public/pincode-check', payload: { pincode: '12' } })).statusCode).toBe(400)
    for (let i = 0; i < 2; i++) expect((await t.app.inject({ method: 'POST', url: '/api/public/subscribe', payload: { email: 'a@example.com' } })).statusCode).toBe(200)
  })
})
