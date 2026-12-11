import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, setUnauthorizedHandler } from './client'

afterEach(() => vi.unstubAllGlobals())

const sentHeaders = async (init: RequestInit) => {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetchMock)
  await api('/x', init)
  return fetchMock.mock.calls[0]![1].headers as Record<string, string>
}

describe('api client', () => {
  it('sends no JSON content type when there is no body (the server rejects that)', async () => {
    expect((await sentHeaders({ method: 'DELETE' }))['Content-Type']).toBeUndefined()
    expect((await sentHeaders({ method: 'POST' }))['Content-Type']).toBeUndefined()
  })

  it('sends JSON content type with a JSON body', async () => {
    expect((await sentHeaders({ method: 'PUT', body: '{}' }))['Content-Type']).toBe('application/json')
  })

  it('shows a wrong password as an error instead of treating it as an expired session', async () => {
    const expired = vi.fn()
    setUnauthorizedHandler(expired)
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { code: 'invalid_credentials', message: 'Incorrect ID or password' } }), { status: 401 })))
    await expect(api('/auth/login', { method: 'POST', body: '{}' })).rejects.toThrow('Incorrect ID or password')
    expect(expired).not.toHaveBeenCalled()
  })

  it('signs the user out when the session has expired', async () => {
    const expired = vi.fn()
    setUnauthorizedHandler(expired)
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { code: 'unauthorized', message: 'Please sign in' } }), { status: 401 })))
    await expect(api('/pages')).rejects.toThrow('Session expired')
    expect(expired).toHaveBeenCalled()
  })
})
