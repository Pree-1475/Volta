// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { FieldSpec } from '@volta/shared'
import { FieldRenderer } from './FieldRenderer'

describe('FieldRenderer', () => {
  it('renders fields, respects showIf, and emits changes', () => {
    const qc = new QueryClient()
    const onChange = vi.fn()
    const fields: FieldSpec[] = [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'showSub', label: 'Show Subtitle', type: 'bool' },
      { key: 'subtitle', label: 'Subtitle', type: 'text', showIf: { key: 'showSub', equals: true } },
    ]

    render(
      <QueryClientProvider client={qc}>
        <FieldRenderer fields={fields} value={{ title: 'Hello', showSub: false }} onChange={onChange} />
      </QueryClientProvider>,
    )

    expect(screen.getByDisplayValue('Hello')).toBeTruthy()
    expect(screen.queryByText('Subtitle')).toBeNull()

    fireEvent.change(screen.getByDisplayValue('Hello'), { target: { value: 'World' } })
    expect(onChange).toHaveBeenCalledWith({ title: 'World', showSub: false })
  })
})
