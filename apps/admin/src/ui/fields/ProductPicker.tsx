import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { FieldProps } from './types'

export interface Hit { id: string; name: string; price: number; category: { name: string } | null }
const SHOWN = 30

function useDebounced(value: string, ms = 250) {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

/** Names for the chosen ids (only the first few are looked up; a collection can hold thousands). */
function useNames(ids: string[]) {
  const key = ids.join(',')
  const { data } = useQuery({
    queryKey: ['product-names', key],
    enabled: ids.length > 0,
    queryFn: () => api<{ items: Hit[] }>(`/products?ids=${key}&limit=200`),
  })
  return new Map((data?.items ?? []).map((p) => [p.id, p.name]))
}

/** Type to find a product, then click to choose it. Works for a catalogue of any size. */
export function ProductSearch({ label, exclude, onPick }: { label: string; exclude: string[]; onPick: (p: Hit) => void }) {
  const [text, setText] = useState('')
  const q = useDebounced(text.trim())
  const { data, isFetching } = useQuery({
    queryKey: ['product-search', q],
    queryFn: () => api<{ items: Hit[] }>(`/products?limit=12${q ? `&q=${encodeURIComponent(q)}` : ''}`),
  })
  const hits = (data?.items ?? []).filter((p) => !exclude.includes(p.id))
  return (
    <div>
      <input type="search" className="adm-input" aria-label={`Search products for ${label}`} placeholder="Search products by name…" value={text} onChange={(e) => setText(e.target.value)} />
      <ul className="adm-picklist" aria-busy={isFetching}>
        {hits.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => { onPick(p); setText('') }}>
              <span>{p.name}</span>
              <span className="adm-help">{p.category?.name} · ₹{p.price.toLocaleString('en-IN')}</span>
            </button>
          </li>
        ))}
        {!isFetching && hits.length === 0 && <li className="adm-help" style={{ padding: 8 }}>{q ? 'No products match.' : 'No more products.'}</li>}
      </ul>
    </div>
  )
}

/** Choose several products. */
export function ProductListField({ spec, value, set }: FieldProps) {
  const selected = Array.isArray(value) ? (value as string[]) : []
  const names = useNames(selected.slice(0, SHOWN))
  return (
    <fieldset className="adm-field" style={{ border: 0, padding: 0 }}>
      <legend style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>{spec.label} ({selected.length})</legend>
      {spec.hint && <span className="adm-help" style={{ display: 'block', marginBottom: 6 }}>{spec.hint}</span>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {selected.slice(0, SHOWN).map((id) => (
          <span key={id} className="adm-badge" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            {names.get(id) ?? '…'}
            <button type="button" aria-label={`Remove ${names.get(id) ?? 'product'}`} onClick={() => set(selected.filter((x) => x !== id))} style={{ border: 0, background: 'none', cursor: 'pointer' }}>×</button>
          </span>
        ))}
        {selected.length > SHOWN && <span className="adm-help">and {selected.length - SHOWN} more</span>}
        {selected.length > 0 && <button type="button" className="adm-btn" onClick={() => window.confirm(`Remove all ${selected.length} products from this list?`) && set([])}>Remove all</button>}
      </div>
      <ProductSearch label={spec.label} exclude={selected} onPick={(p) => set([...selected, p.id])} />
    </fieldset>
  )
}

/** Choose one product. */
export function ProductRefField({ spec, value, set }: FieldProps) {
  const id = typeof value === 'string' ? value : ''
  const names = useNames(id ? [id] : [])
  return (
    <div className="adm-field">
      <span style={{ fontSize: 12, fontWeight: 500 }}>{spec.label}</span>
      {id && (
        <div style={{ margin: '6px 0' }}>
          <span className="adm-badge">{names.get(id) ?? '…'}</span>{' '}
          <button type="button" className="adm-btn" onClick={() => set('')}>Clear</button>
        </div>
      )}
      <ProductSearch label={spec.label} exclude={id ? [id] : []} onPick={(p) => set(p.id)} />
    </div>
  )
}
