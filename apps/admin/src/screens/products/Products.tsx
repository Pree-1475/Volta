import { useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { PageHeader } from '../../ui/PageHeader'
import { useThumbs } from '../../ui/useThumbs'
import { useToast } from '../../ui/Toast'
import { useUnsaved } from '../../ui/useUnsaved'
import { message } from '../Resource'
import { ProductForm } from './ProductForm'
import { emptyProduct, type ProductDetail, type ProductRow } from './types'

const PAGE_SIZE = 50

type ImportResult = { results: Array<{ row: number; slug: string; action: string; message?: string }> }

export function Products() {
  const qc = useQueryClient()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [featuredOnly, setFeaturedOnly] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [page, setPage] = useState(0)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [editing, setEditing] = useState<ProductDetail | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const unsaved = useUnsaved(editing, !!editing)

  const { data: list, isLoading } = useQuery({
    queryKey: ['products', q, statusFilter, featuredOnly, categoryFilter, page],
    placeholderData: keepPreviousData,
    queryFn: () => {
      const sp = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE) })
      if (q) sp.set('q', q)
      if (statusFilter) sp.set('status', statusFilter)
      if (featuredOnly) sp.set('featured', 'true')
      if (categoryFilter) sp.set('category', categoryFilter)
      return api<{ items: ProductRow[]; total: number }>(`/products?${sp}`)
    },
  })
  const rows = list?.items ?? []
  const thumbs = useThumbs(rows.map((r) => r.primaryMediaId))
  const { data: cats } = useQuery({ queryKey: ['categories'], queryFn: () => api<{ items: Array<{ id: string; name: string }> }>('/categories') })
  const { data: filters } = useQuery({ queryKey: ['/filters'], queryFn: () => api<{ items: Array<{ key: string; title: string; options: string[] }> }>('/filters') })
  const { data: collections } = useQuery({ queryKey: ['/collections'], queryFn: () => api<{ items: Array<{ id: string; title: string; type: string }> }>('/collections') })

  const attempt = async (action: () => Promise<unknown>, done: string) => {
    setError('')
    setBusy(true)
    try {
      await action()
      await qc.invalidateQueries({ queryKey: ['products'] })
      toast(done)
      return true
    } catch (err) {
      setError(message(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  const openEdit = async (id: string) => {
    setError('')
    try {
      setEditing(await api<ProductDetail>(`/products/${id}`))
    } catch (err) {
      setError(message(err))
    }
  }

  const save = async () => {
    if (!editing) return
    const attributes = Object.fromEntries(Object.entries(editing.attributes).filter(([, v]) => v.length > 0))
    const body = JSON.stringify({ ...editing, attributes })
    const done = await attempt(() => (editing.id ? api(`/products/${editing.id}`, { method: 'PUT', body }) : api('/products', { method: 'POST', body })), 'Product saved')
    if (done) setEditing(null)
  }

  const remove = async () => {
    if (!editing?.id || !window.confirm(`Delete ${editing.name}? This cannot be undone. (To hide it instead, set it to Draft.)`)) return
    const done = await attempt(() => api(`/products/${editing.id}`, { method: 'DELETE' }), 'Product deleted')
    if (done) setEditing(null)
  }

  const bulk = async (change: { status?: 'draft' | 'active' | 'archived'; featured?: boolean }, done: string) => {
    const ok = await attempt(() => api('/products/bulk', { method: 'POST', body: JSON.stringify({ ids: selectedIds, ...change }) }), `${selectedIds.length} products ${done}`)
    if (ok) setSelectedIds([])
  }
  /** Changing what is listed starts again from the first page with nothing selected. */
  const refine = (change: () => void) => { change(); setPage(0); setSelectedIds([]) }
  const pages = Math.max(1, Math.ceil((list?.total ?? 0) / PAGE_SIZE))

  const importCsv = async (file: File | undefined) => {
    if (!file) return
    setError('')
    try {
      const csv = await file.text()
      const post = (dryRun: boolean) => api<ImportResult>('/products/import', { method: 'POST', body: JSON.stringify({ csv, dryRun }) })
      const { results } = await post(true)
      const bad = results.filter((r) => r.action === 'error')
      const summary = `${results.length - bad.length} products can be imported (${results.filter((r) => r.action === 'update').length} updates).`
      if (bad.length) {
        setError(`${summary} ${bad.length} rows have problems, so nothing was imported: ${bad.slice(0, 5).map((r) => `row ${r.row} (${r.slug || 'no slug'}): ${r.message}`).join('; ')}`)
        return
      }
      if (!window.confirm(`${summary} Import now?`)) return
      await post(false)
      await qc.invalidateQueries({ queryKey: ['products'] })
      toast('Products imported')
    } catch (err) {
      setError(message(err))
    }
  }

  const leave = () => { if (unsaved.confirmLeave()) { setEditing(null); setError('') } }

  if (editing) {
    return (
      <div>
        <PageHeader title={editing.id ? editing.name || 'Edit product' : 'New product'} lede="Everything shoppers see on this product's page." back={{ label: 'Products', onClick: leave }}>
          <button type="button" className="adm-btn" onClick={leave}>Cancel</button>
          {editing.id && <button type="button" className="adm-btn adm-btn--danger" disabled={busy} onClick={remove}>Delete</button>}
          <button type="button" className="adm-btn adm-btn--primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save product'}</button>
        </PageHeader>
        {error && <p role="alert" className="adm-error">{error}</p>}
        <ProductForm product={editing} onChange={setEditing} categories={cats?.items ?? []} filters={filters?.items ?? []} collections={collections?.items ?? []} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Products" lede="Everything you sell. Shoppers see only products that are Active.">
        <a href="/api/admin/products/export" className="adm-btn">Export CSV</a>
        <label className="adm-btn">
          Import CSV
          <input type="file" accept=".csv,text/csv" hidden onChange={(e) => { void importCsv(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setEditing(emptyProduct(cats?.items?.[0]?.id || ''))}>+ New product</button>
      </PageHeader>
      {error && <p role="alert" className="adm-error">{error}</p>}

      <div className="adm-card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input type="search" className="adm-input" style={{ maxWidth: 260 }} placeholder="Search products…" aria-label="Search products" value={q} onChange={(e) => refine(() => setQ(e.target.value))} />
        <select className="adm-select" style={{ maxWidth: 160 }} aria-label="Filter by status" value={statusFilter} onChange={(e) => refine(() => setStatusFilter(e.target.value))}>
          <option value="">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option>
        </select>
        <select className="adm-select" style={{ maxWidth: 200 }} aria-label="Filter by category" value={categoryFilter} onChange={(e) => refine(() => setCategoryFilter(e.target.value))}>
          <option value="">All categories</option>
          {cats?.items?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="adm-check"><input type="checkbox" checked={featuredOnly} onChange={(e) => refine(() => setFeaturedOnly(e.target.checked))} /> Featured only</label>
        <span className="adm-help">{list ? `${list.total.toLocaleString('en-IN')} product${list.total === 1 ? '' : 's'}` : ''}</span>
        {selectedIds.length > 0 && (
          <div className="adm-actions" style={{ marginLeft: 'auto' }}>
            <span className="adm-help">{selectedIds.length} selected</span>
            <button type="button" className="adm-btn" disabled={busy} onClick={() => void bulk({ status: 'active' }, 'set to active')}>Make active</button>
            <button type="button" className="adm-btn" disabled={busy} onClick={() => void bulk({ status: 'draft' }, 'set to draft')}>Make draft</button>
            <button type="button" className="adm-btn" disabled={busy} onClick={() => void bulk({ featured: true }, 'featured')}>Feature</button>
            <button type="button" className="adm-btn" disabled={busy} onClick={() => void bulk({ featured: false }, 'unfeatured')}>Unfeature</button>
          </div>
        )}
      </div>

      <div className="adm-card">
        {isLoading ? <p>Loading…</p> : rows.length === 0 ? <p className="adm-help">{q || statusFilter || featuredOnly || categoryFilter ? 'No products match.' : 'No products yet. Add your first one.'}</p> : (
          <table className="adm-table">
            <thead><tr><th><input type="checkbox" aria-label="Select all" checked={rows.length > 0 && selectedIds.length === rows.length} onChange={(e) => setSelectedIds(e.target.checked ? rows.map((r) => r.id) : [])} /></th><th></th><th>Name</th><th>Category</th><th>From</th><th>Photos</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><input type="checkbox" aria-label={`Select ${p.name}`} checked={selectedIds.includes(p.id)} onChange={() => setSelectedIds((prev) => (prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]))} /></td>
                  <td>{p.primaryMediaId && thumbs.get(p.primaryMediaId) ? <img className="adm-thumb" src={thumbs.get(p.primaryMediaId)} alt="" loading="lazy" /> : <span className="adm-thumb adm-thumb--empty">No photo</span>}</td>
                  <td><strong>{p.name}</strong>{p.featured && <span className="adm-badge" style={{ marginLeft: 8 }}>★ Featured</span>}<div className="adm-help">/{p.slug}</div></td>
                  <td>{p.category?.name || '—'}</td>
                  <td>₹{p.price.toLocaleString('en-IN')}</td>
                  <td>{p.mediaCount}</td>
                  <td><span className={`adm-badge adm-badge--${p.status}`}>{p.status}</span></td>
                  <td className="adm-end"><button type="button" className="adm-btn" onClick={() => void openEdit(p.id)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {pages > 1 && (
          <div className="adm-pager">
            <button type="button" className="adm-btn" disabled={page === 0} onClick={() => { setPage(page - 1); setSelectedIds([]) }}>← Previous</button>
            <span className="adm-help">Page {(page + 1).toLocaleString('en-IN')} of {pages.toLocaleString('en-IN')}</span>
            <button type="button" className="adm-btn" disabled={page + 1 >= pages} onClick={() => { setPage(page + 1); setSelectedIds([]) }}>Next →</button>
          </div>
        )}
      </div>
    </div>
  )
}
