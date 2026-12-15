// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CategoryGroupsScreen } from './CategoryGroups'
import { ToastProvider } from '../ui/Toast'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const arrangement = {
  groups: [{ id: 'g1', name: 'Necklaces', categories: [{ id: 'c1', name: 'Antique Necklace', status: 'active' }, { id: 'c2', name: 'Kundan Necklace', status: 'active' }] }],
  ungrouped: [{ id: 'c3', name: 'Gift Card', status: 'active' }],
}

describe('Category groups screen', () => {
  it('moves a category onto a group and saves the new arrangement', async () => {
    const sent: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.body) sent.push(String(init.body))
      return new Response(JSON.stringify(arrangement), { status: 200, headers: { 'content-type': 'application/json' } })
    }))
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ToastProvider><CategoryGroupsScreen /></ToastProvider></QueryClientProvider>)
    await screen.findByDisplayValue('Necklaces')
    expect(((await screen.findByRole('button', { name: 'Saved' })) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Move Gift Card to another group'), { target: { value: 'g1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(JSON.parse(sent[0]!).groups).toEqual([{ id: 'g1', name: 'Necklaces', categoryIds: ['c1', 'c2', 'c3'] }])
  })
})
