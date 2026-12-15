import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'
import { useUnsaved } from '../ui/useUnsaved'
import { ProductSearch } from '../ui/fields/ProductPicker'
import { message } from './Resource'

interface FeaturedProduct { id: string; name: string; price: number; status: string; category: string | null }
interface FeaturedCategory { id: string; name: string; status: string }
interface Featured { products: FeaturedProduct[]; totalProducts: number; categories: FeaturedCategory[] }

/** The home page's product row shows this many by default (each carousel block can change it). */
const HOME_ROW = 12

function move<T>(list: T[], from: number, by: number): T[] {
  const to = from + by
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  next.splice(to, 0, next.splice(from, 1)[0]!)
  return next
}

function Ordered<T extends { id: string }>({ items, set, label, line, mark }: { items: T[]; set: (next: T[]) => void; label: (i: T) => string; line: (i: T) => string; mark?: (index: number) => string }) {
  if (items.length === 0) return <p className="adm-help">Nothing chosen yet.</p>
  return (
    <ol className="adm-ordered">
      {items.map((it, i) => (
        <li key={it.id}>
          <span className="adm-ordered__n">{i + 1}</span>
          <span className="adm-ordered__text"><strong>{label(it)}</strong><span className="adm-help">{line(it)}{mark?.(i) ? ` · ${mark(i)}` : ''}</span></span>
          <span className="adm-actions">
            <button type="button" className="adm-btn" aria-label={`Move ${label(it)} up`} disabled={i === 0} onClick={() => set(move(items, i, -1))}>↑</button>
            <button type="button" className="adm-btn" aria-label={`Move ${label(it)} down`} disabled={i === items.length - 1} onClick={() => set(move(items, i, 1))}>↓</button>
            <button type="button" className="adm-btn" aria-label={`Remove ${label(it)}`} onClick={() => set(items.filter((x) => x.id !== it.id))}>Remove</button>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** One place to choose, order and remove what the home page and shop page show first. */
export function FeaturedScreen() {
  const qc = useQueryClient()
  const toast = useToast()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [ready, setReady] = useState(false)
  const [products, setProducts] = useState<FeaturedProduct[]>([])
  const [cats, setCats] = useState<FeaturedCategory[]>([])
  const { data } = useQuery({ queryKey: ['featured'], queryFn: () => api<Featured>('/featured') })
  const { data: allCats } = useQuery({ queryKey: ['categories'], queryFn: () => api<{ items: Array<FeaturedCategory & { slug: string }> }>('/categories') })
  const { dirty } = useUnsaved({ p: products.map((x) => x.id), c: cats.map((x) => x.id) }, ready)

  useEffect(() => {
    if (!data) return
    setProducts(data.products)
    setCats(data.categories)
    setReady(true)
  }, [data])

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      await api('/featured', { method: 'PUT', body: JSON.stringify({ productIds: products.map((p) => p.id), categoryIds: cats.map((c) => c.id) }) })
      await qc.invalidateQueries({ queryKey: ['featured'] })
      await qc.invalidateQueries({ queryKey: ['categories'] })
      toast('Featured saved. The shop updates within a minute.')
    } catch (err) {
      setError(message(err))
    } finally {
      setSaving(false)
    }
  }

  const addable = (allCats?.items ?? []).filter((c) => !cats.some((x) => x.id === c.id))
  const hidden = (data?.totalProducts ?? 0) - products.length

  return (
    <div>
      <PageHeader title="Featured" lede="Choose what the shop shows first. The order here is the order shoppers see.">
        <button type="button" className="adm-btn adm-btn--primary" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}</button>
      </PageHeader>
      {error && <p role="alert" className="adm-error">{error}</p>}

      <section className="adm-card">
        <h2>Featured products ({products.length})</h2>
        <p className="adm-lede">Shown in the "Featured pieces" rows on the home page and at the top of the shop page, and they come first when shoppers sort by Featured. Pick your best pieces: the first {HOME_ROW} fill the home page row.</p>
        <Ordered items={products} set={setProducts} label={(p) => p.name} line={(p) => `${p.category ?? 'No category'} · ₹${p.price.toLocaleString('en-IN')}${p.status !== 'active' ? ` · ${p.status} (not shown)` : ''}`} mark={(i) => (i === HOME_ROW ? 'rows above this one fit the home page' : '')} />
        {hidden > 0 && <p className="adm-help">{hidden} more featured products are not listed here (only the first 100 can be managed). Save to keep just these.</p>}
        <h3 style={{ margin: '18px 0 6px', fontSize: 14 }}>Add a product</h3>
        <ProductSearch label="Featured products" exclude={products.map((p) => p.id)} onPick={(p) => setProducts([...products, { id: p.id, name: p.name, price: p.price, status: 'active', category: p.category?.name ?? null }])} />
      </section>

      <section className="adm-card">
        <h2>Featured categories ({cats.length})</h2>
        <p className="adm-lede">Shown as picture cards under "Shop by category" on the home page and the shop page. A category without a picture shows its first product's photo.</p>
        <Ordered items={cats} set={setCats} label={(c) => c.name} line={(c) => (c.status === 'active' ? 'Shown' : `${c.status} (not shown)`)} />
        {cats.length < 12 ? (
          <label className="adm-field" style={{ marginTop: 14 }}>
            <span style={{ fontSize: 12, fontWeight: 500 }}>Add a category</span>
            <select className="adm-input" value="" onChange={(e) => { const c = addable.find((x) => x.id === e.target.value); if (c) setCats([...cats, { id: c.id, name: c.name, status: c.status }]) }}>
              <option value="">Choose a category…</option>
              {addable.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        ) : <p className="adm-help">That's the most a row can show (12).</p>}
      </section>
    </div>
  )
}
