// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MediaLibrary } from './Media'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const item = { id: 'a1', filename: 'ring.jpg', width: 1200, height: 800, bytes: 204800, altDefault: 'Gold ring', thumbUrl: 'https://cdn.test/a1/w400.webp', url: 'https://cdn.test/a1/w1200.webp' }

function stubApi() {
  const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify({ items: [item], total: 1 }), { status: 200, headers: { 'content-type': 'application/json' } }))
  vi.stubGlobal('fetch', fetchMock)
  render(<QueryClientProvider client={new QueryClient()}><MediaLibrary /></QueryClientProvider>)
  return fetchMock
}

describe('MediaLibrary', () => {
  it('shows each image from the API thumbnail with its size and description', async () => {
    stubApi()
    const img = await screen.findByAltText('Gold ring')
    expect(img.getAttribute('src')).toBe(item.thumbUrl)
    expect(screen.getByText('1200 × 800 · 200 KB')).toBeTruthy()
    expect(screen.getByText('1 image')).toBeTruthy()
  })

  it('searches with the parameter the API reads', async () => {
    const fetchMock = stubApi()
    await screen.findByAltText('Gold ring')
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), { target: { value: 'ring' } })
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes('search=ring'))).toBe(true))
  })
})
