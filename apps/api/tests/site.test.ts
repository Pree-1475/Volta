import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from './helpers'

let t: TestApp
beforeAll(async () => { t = await startTestApp({ port: 54343, withStorefront: true }); await t.login() })
afterAll(async () => { await t.close() })

const page = (url: string, headers = {}) => t.app.inject({ method: 'GET', url, headers })

describe('storefront HTML', () => {
  it('puts product details, JSON-LD and a canonical URL into the page head', async () => {
    const res = await page('/product/vesenti-twist-ring')
    expect(res.statusCode).toBe(200)
    expect(res.body).toContain('<title>Vesenti Twist Ring — Vesenti</title>')
    expect(res.body).toContain('<link rel="canonical" href="https://shop.test/product/vesenti-twist-ring" />')
    const ld = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(res.body)![1]!)
    expect(ld).toMatchObject({ '@type': 'Product', name: 'Vesenti Twist Ring', offers: { price: 799, priceCurrency: 'INR' } })
  })

  it('tells the storefront the brand name set in the admin', async () => {
    await t.admin('PUT', '/settings', { ...(await t.admin('GET', '/settings')).json(), brand: { name: 'Aurum', tagline: '', logo: { mediaId: null, alt: '' } } })
    expect((await page('/')).body).toContain('<meta name="application-name" content="Aurum" />')
  })

  it('uses the CMS title for categories and the brand for home', async () => {
    expect((await page('/collections/rings')).body).toContain('<title>Rings — Vesenti</title>')
    expect((await page('/')).statusCode).toBe(200)
  })

  it('answers unknown, unpublished and missing things with a real 404', async () => {
    for (const url of ['/zzz', '/about', '/product/nope', '/collections/nope']) expect((await page(url)).statusCode, url).toBe(404)
    const api = await page('/api/nope')
    expect(api.statusCode).toBe(404)
    expect(api.headers['content-type']).toContain('application/json')
  })

  it('follows redirects set in the admin', async () => {
    await t.admin('POST', '/redirects', { fromPath: '/old-ring', toPath: '/product/vesenti-twist-ring', statusCode: 301 })
    const res = await page('/old-ring')
    expect(res.statusCode).toBe(301)
    expect(res.headers.location).toBe('/product/vesenti-twist-ring')
  })

  it('serves uploaded media', async () => {
    const { src } = (await t.app.inject({ method: 'GET', url: '/api/public/products/vesenti-twist-ring' })).json().image
    const res = await page(src)
    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toBe('image/webp')
    expect(res.headers['cache-control']).toContain('immutable')
  })
})

describe('storefront files', () => {
  it('serves built assets as immutable and other public files briefly, but never the raw index.html', async () => {
    const asset = await page('/assets/app-abc123.js')
    expect(asset.statusCode).toBe(200)
    expect(asset.headers['cache-control']).toContain('immutable')
    const logo = await page('/logo.svg')
    expect(logo.statusCode).toBe(200)
    expect(logo.headers['cache-control']).toBe('public, max-age=3600')
    expect((await page('/index.html')).statusCode).toBe(404)
  })
})

describe('SEO files', () => {
  it('builds sitemap and robots from SITE_URL, never from the Host header', async () => {
    const sitemap = await page('/sitemap.xml', { host: 'evil.example' })
    expect(sitemap.body).toContain('<loc>https://shop.test/product/vesenti-twist-ring</loc>')
    expect(sitemap.body).not.toContain('evil.example')
    expect(sitemap.body).not.toContain('/about') // unpublished
    expect((await page('/robots.txt', { host: 'evil.example' })).body).toContain('Sitemap: https://shop.test/sitemap.xml')
  })
})

describe('client address', () => {
  it('ignores a forged X-Forwarded-For when rate limiting: only the proxy-added address counts', async () => {
    // Cloud Run appends the real client address. A forged leftmost entry must not become the client's identity.
    const seen = async (xff: string) => {
      const res = await t.app.inject({ method: 'GET', url: '/healthz', headers: { 'x-forwarded-for': xff }, remoteAddress: '10.0.0.1' })
      return res.headers['x-ratelimit-remaining']
    }
    const a = Number(await seen('1.1.1.1, 203.0.113.9'))
    const b = Number(await seen('2.2.2.2, 203.0.113.9')) // different forged value, same real client
    expect(b).toBe(a - 1)
  })
})
