import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { reviews } from '../src/db/schema'
import { OWNER, startTestApp, type TestApp } from './helpers'

let t: TestApp
beforeAll(async () => { t = await startTestApp({ port: 54342 }); await t.login() })
afterAll(async () => { await t.close() })

const publicGet = (url: string) => t.app.inject({ method: 'GET', url: `/api/public${url}` })

describe('auth', () => {
  it('refuses a password change when the current password is wrong, without signing the user out', async () => {
    const res = await t.admin('POST', '/auth/change-password', { currentPassword: 'not-the-password', newPassword: 'a-brand-new-password' })
    expect(res.statusCode).toBe(400)
    expect(res.json().error.message).toBe('Current password is incorrect')
    expect((await t.admin('GET', '/auth/me')).statusCode).toBe(200)
  })

  it('signs in with an ID (not an email), ignoring letter case', async () => {
    const ok = await t.app.inject({ method: 'POST', url: '/api/admin/auth/login', payload: { username: ` ${OWNER.username.toUpperCase()} `, password: OWNER.password } })
    expect(ok.statusCode).toBe(200)
    expect(ok.json().user.username).toBe(OWNER.username)
    const bad = await t.app.inject({ method: 'POST', url: '/api/admin/auth/login', payload: { username: 'nobody', password: 'x' } })
    expect(bad.statusCode).toBe(401)
    expect(bad.json().error.message).toBe('Incorrect ID or password')
  })

  it('rejects anonymous calls and mutations without a CSRF token', async () => {
    expect((await t.app.inject({ method: 'GET', url: '/api/admin/categories' })).statusCode).toBe(401)
    const login = await t.app.inject({ method: 'POST', url: '/api/admin/auth/login', payload: OWNER })
    const cookie = String(login.headers['set-cookie']).split(';')[0]!
    const noCsrf = await t.app.inject({ method: 'POST', url: '/api/admin/categories', headers: { cookie }, payload: { slug: 'x', name: 'X' } })
    expect(noCsrf.statusCode).toBe(403)
  })

  it('locks the account after repeated wrong passwords', async () => {
    const attempt = () => t.app.inject({ method: 'POST', url: '/api/admin/auth/login', payload: { username: 'locked-user', password: 'wrong-password' } })
    await t.admin('POST', '/users', { username: 'locked-user', name: 'Locked', role: 'editor', password: 'correct-horse-123' })
    const codes: number[] = []
    for (let i = 0; i < 6; i++) codes.push((await attempt()).statusCode)
    expect(codes.slice(0, 5).every((c) => c === 401)).toBe(true)
    expect(codes[5]).toBe(429)
    const right = await t.app.inject({ method: 'POST', url: '/api/admin/auth/login', payload: { username: 'locked-user', password: 'correct-horse-123' } })
    expect(right.statusCode).toBe(429)
  })
})

describe('products', () => {
  it('keeps drafts private, needs a photo to go live, and goes public when active', async () => {
    const cat = (await t.admin('GET', '/categories')).json().items.find((c: { slug: string }) => c.slug === 'rings')
    const media = (await t.admin('GET', '/media')).json().items[0]
    const body = { slug: 'test-ring', name: 'Test Ring', categoryId: cat.id, status: 'draft', variants: [{ label: 'Standard', price: 1000 }], media: [] }

    const created = await t.admin('POST', '/products', body)
    expect(created.statusCode).toBe(201)
    const id = created.json().id
    expect((await publicGet('/products/test-ring')).statusCode).toBe(404)

    expect((await t.admin('PUT', `/products/${id}`, { ...body, status: 'active' })).statusCode).toBe(400)
    const live = await t.admin('PUT', `/products/${id}`, { ...body, status: 'active', media: [{ mediaId: media.id, alt: 'A ring' }] })
    expect(live.statusCode).toBe(200)
    const pub = (await publicGet('/products/test-ring')).json()
    expect(pub).toMatchObject({ name: 'Test Ring', price: 1000, compareAt: null })
    expect(pub.images[0].alt).toBe('A ring')

    expect((await t.admin('PUT', `/products/${id}`, { ...body, status: 'archived' })).statusCode).toBe(200)
    expect((await publicGet('/products/test-ring')).statusCode).toBe(404)
  })

  it('rejects a compare-at price that is not higher than the price', async () => {
    const cat = (await t.admin('GET', '/categories')).json().items[0]
    const res = await t.admin('POST', '/products', { slug: 'bad-price', name: 'Bad', categoryId: cat.id, variants: [{ label: 'S', price: 500, compareAt: 400 }] })
    expect(res.statusCode).toBe(400)
  })
})

describe('pages', () => {
  it('validates strictly on publish, numbers versions, and restores', async () => {
    const created = await t.admin('POST', '/pages', { slug: 'story', title: 'Story', template: 'content', seo: { title: '', description: '', imageId: null } })
    const id = created.json().id
    const draft = (blocks: object[]) => t.admin('PUT', `/pages/${id}/draft`, { blocks })
    const block = (props: object) => [{ id: 'b1', type: 'rich_text', visible: true, props }]

    await draft([{ id: 'sp', type: 'spacer', visible: true, props: { size: 'enormous' } }]) // a draft may hold mistakes
    const rejected = await t.admin('POST', `/pages/${id}/publish`, { note: '' })
    expect(rejected.statusCode).toBe(422)
    expect((await publicGet('/pages/story')).statusCode).toBe(404)

    await draft(block({ heading: 'Our story', content: 'First **version**' }))
    expect((await t.admin('POST', `/pages/${id}/publish`, { note: 'first' })).json().number).toBe(1)
    await draft(block({ heading: 'Our story', content: 'Second version' }))
    expect((await t.admin('POST', `/pages/${id}/publish`, { note: '' })).json().number).toBe(2)
    expect((await publicGet('/pages/story')).json().blocks[0].props.content).toBe('Second version')

    await draft([{ ...block({ heading: 'x', content: 'y' })[0], visible: false }])
    expect((await publicGet('/pages/story')).json().blocks[0].props.content).toBe('Second version') // drafts never leak

    await t.admin('POST', `/pages/${id}/restore/1`)
    const restored = (await t.admin('GET', `/pages/${id}`)).json()
    expect(restored.draftBlocks[0].props.content).toBe('First **version**')
    expect((await publicGet('/pages/story')).json().blocks[0].props.content).toBe('Second version') // restore only touches the draft
  })

  it('hides invisible blocks from the public page', async () => {
    const created = await t.admin('POST', '/pages', { slug: 'hidden-test', title: 'H', template: 'content', seo: { title: '', description: '', imageId: null } })
    const id = created.json().id
    await t.admin('PUT', `/pages/${id}/draft`, { blocks: [
      { id: 'a', type: 'rich_text', visible: true, props: { heading: 'Shown', content: 'x' } },
      { id: 'b', type: 'rich_text', visible: false, props: { heading: 'Hidden', content: 'x' } },
    ] })
    await t.admin('POST', `/pages/${id}/publish`, { note: '' })
    expect((await publicGet('/pages/hidden-test')).json().blocks.map((b: { id: string }) => b.id)).toEqual(['a'])
  })
})

describe('media', () => {
  it('lists just the images asked for by id', async () => {
    const all = (await t.admin('GET', '/media')).json().items
    const some = await t.admin('GET', `/media?ids=${all[0].id},${all[1].id}`)
    expect(some.json().items.map((m: { id: string }) => m.id).sort()).toEqual([all[0].id, all[1].id].sort())
    expect((await t.admin('GET', '/media?ids=not-an-id')).statusCode).toBe(400)
  })

  it('refuses to delete an image that is still used', async () => {
    const used = (await t.admin('GET', '/media')).json().items[0]
    const res = await t.admin('DELETE', `/media/${used.id}`)
    expect(res.statusCode).toBe(409)
    expect(res.json().error.message).toMatch(/in use/i)
  })
})

describe('reviews', () => {
  it('cannot be written or edited by the owner, only shown, hidden, featured or deleted', async () => {
    const body = { author: 'Someone', rating: 5, body: 'Lovely', status: 'approved' }
    expect((await t.admin('POST', '/reviews', body)).statusCode).toBe(404)

    const [row] = await t.app.db.insert(reviews).values({ author: 'A Customer', rating: 4, body: 'Nice ring', status: 'pending' }).returning()
    expect((await t.admin('PUT', `/reviews/${row!.id}`, body)).statusCode).toBe(404)

    expect((await t.admin('POST', `/reviews/${row!.id}/approve`)).json().status).toBe('approved')
    expect((await t.admin('PATCH', `/reviews/${row!.id}`, { featured: true })).json().featured).toBe(true)
    expect((await t.admin('POST', `/reviews/${row!.id}/reject`)).json()).toMatchObject({ status: 'rejected', body: 'Nice ring' })
    expect((await t.admin('DELETE', `/reviews/${row!.id}`)).statusCode).toBe(204)
  })
})

describe('dashboard checklist', () => {
  it('asks for real contact details while the placeholders are still there', async () => {
    const list = (await t.admin('GET', '/dashboard')).json().checklist as Array<{ id: string; done: boolean }>
    expect(list.find((c) => c.id === 'contact')!.done).toBe(false)
    const settings = (await t.admin('GET', '/settings')).json()
    await t.admin('PUT', '/settings', { ...settings, contact: { ...settings.contact, phone: '+91 90000 11111', whatsapp: '919000011111', email: 'shop@realdomain.in' } })
    const after = (await t.admin('GET', '/dashboard')).json().checklist as Array<{ id: string; done: boolean }>
    expect(after.find((c) => c.id === 'contact')!.done).toBe(true)
  })
})
