import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { media, productMedia, products } from '../src/db/schema'
import { detachThumbnails, parseSpecs } from '../src/db/seed/kushals-photos'
import { startTestApp, type TestApp } from './helpers'

describe('parseSpecs', () => {
  it('reads the label / value table of a source product page', () => {
    const html = `<table id="KushTable"><tbody>
      <tr><th scope="row">Design No:</th><td>185134</td></tr>
      <tr><th scope="row">Base Metal:</th><td>Copper Alloy</td></tr>
      <tr><th scope="row">Stone:</th><td>Synthetic Stones &amp; Beads</td></tr>
      <tr><th scope="row">Weight:</th><td> 40&nbsp;g </td></tr>
      <tr><th scope="row">Empty:</th><td></td></tr>
    </tbody></table>`
    expect(parseSpecs(html)).toEqual([['Design No', '185134'], ['Base Metal', 'Copper Alloy'], ['Stone', 'Synthetic Stones & Beads'], ['Weight', '40 g']])
  })

  it('returns nothing when there is no table', () => {
    expect(parseSpecs('<p>Lovely bajuband</p>')).toEqual([])
  })
})

describe('detachThumbnails', () => {
  let t: TestApp
  beforeAll(async () => { t = await startTestApp({ port: 54349 }) })
  afterAll(async () => { await t.close() })

  const thumb = async (key: string) => (await t.db.insert(media).values({ storageKey: `m/${key}`, filename: `${key}.jpg`, mime: 'image/jpeg', width: 300, height: 300, bytes: 1000, variants: [] }).returning())[0]!

  it('detaches thumbnails, hides a visible product left with none, and keeps one that still has a full-size photo', async () => {
    const [onlyThumb, mixed] = await t.db.select().from(products).where(eq(products.status, 'active')).limit(2)
    // One product's every photo becomes a thumbnail; the other gets an extra thumbnail beside its full-size photos.
    for (const row of await t.db.select().from(productMedia).where(eq(productMedia.productId, onlyThumb!.id))) await t.db.update(media).set({ width: 300 }).where(eq(media.id, row.mediaId))
    for (const row of await t.db.select().from(productMedia).where(eq(productMedia.productId, mixed!.id))) await t.db.update(media).set({ width: 1200 }).where(eq(media.id, row.mediaId))
    const extra = await thumb('extra')
    await t.db.insert(productMedia).values({ productId: mixed!.id, mediaId: extra.id, alt: '', role: 'studio', sortOrder: 99 })

    const result = await detachThumbnails(t.db)
    expect(result.hidden).toBeGreaterThanOrEqual(1)
    expect(result.ids).toContain(extra.id)
    expect((await t.db.select().from(products).where(eq(products.id, onlyThumb!.id)))[0]!.status).toBe('archived')
    expect((await t.db.select().from(products).where(eq(products.id, mixed!.id)))[0]!.status).toBe('active')
    expect(await t.db.select().from(productMedia).where(eq(productMedia.mediaId, extra.id))).toHaveLength(0)
    expect((await t.db.select().from(productMedia).where(eq(productMedia.productId, mixed!.id))).length).toBeGreaterThan(0)
  })
})
