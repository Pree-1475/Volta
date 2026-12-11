// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { FieldSpec } from '@volta/shared'
import { FieldRenderer } from './FieldRenderer'

afterEach(cleanup)

function show(fields: FieldSpec[], value: Record<string, unknown>, onChange = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FieldRenderer fields={fields} value={value} onChange={onChange} categories={[{ slug: 'rings', name: 'Rings' }]} />
    </QueryClientProvider>,
  )
  return onChange
}

const link: FieldSpec = { key: 'link', label: 'Link', type: 'link' }
const faqList = (extra: Partial<Extract<FieldSpec, { type: 'list' }>> = {}): FieldSpec => ({
  key: 'items', label: 'Questions', type: 'list', itemLabel: 'Question', itemTitleKey: 'question',
  fields: [{ key: 'question', label: 'Question', type: 'text' }], newItem: () => ({ question: 'New question' }), ...extra,
})

describe('FieldRenderer', () => {
  it('connects each label to its input and emits changes', () => {
    const onChange = show([{ key: 'title', label: 'Title', type: 'text' }, link], { title: 'Hello' })
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'World' } })
    expect(onChange).toHaveBeenCalledWith({ title: 'World' })
    expect(screen.getByLabelText('Link')).toBeTruthy()
  })

  it('shows a dependent field only while its condition holds', () => {
    const fields: FieldSpec[] = [
      { key: 'on', label: 'Show subtitle', type: 'bool' },
      { key: 'sub', label: 'Subtitle', type: 'text', showIf: { key: 'on', equals: true } },
    ]
    show(fields, { on: false })
    expect(screen.queryByLabelText('Subtitle')).toBeNull()
    cleanup()
    show(fields, { on: true })
    expect(screen.getByLabelText('Subtitle')).toBeTruthy()
  })

  it('adds list items from the block\'s own template, not an empty object', () => {
    const onChange = show([faqList()], { items: [] })
    fireEvent.click(screen.getByRole('button', { name: '+ Add Question' }))
    expect(onChange).toHaveBeenCalledWith({ items: [{ question: 'New question' }] })
  })

  it('respects list minimum and maximum sizes', () => {
    show([faqList({ min: 1, max: 1 })], { items: [{ question: 'Only one' }] })
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Add Question/ })).toBeNull()
    expect(screen.getByText('Only one', { exact: false })).toBeTruthy()
  })

  it('edits one item of a list without touching the others', () => {
    const onChange = show([faqList()], { items: [{ question: 'A' }, { question: 'B' }] })
    expect(screen.queryByLabelText('Question')).toBeNull() // several items start collapsed
    fireEvent.click(screen.getByRole('button', { name: /^Question 2/ }))
    fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'B2' } })
    expect(onChange).toHaveBeenCalledWith({ items: [{ question: 'A' }, { question: 'B2' }] })
  })

  it('offers categories for a category reference', () => {
    const onChange = show([{ key: 'cat', label: 'Category', type: 'categoryRef' }], {})
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'rings' } })
    expect(onChange).toHaveBeenCalledWith({ cat: 'rings' })
  })

  it('opens a new list item straight away', () => {
    function Harness() {
      const [value, setValue] = useState<Record<string, unknown>>({ items: [{ question: 'A' }, { question: 'B' }] })
      return <FieldRenderer fields={[faqList()]} value={value} onChange={setValue} />
    }
    render(<QueryClientProvider client={new QueryClient()}><Harness /></QueryClientProvider>)
    fireEvent.click(screen.getByRole('button', { name: /Add Question/ }))
    expect(screen.getByLabelText('Question')).toBeTruthy()
  })
})
