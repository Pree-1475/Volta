import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { MediaPickerModal } from '../ui/MediaPickerModal'
import { message } from './Resource'

interface ProductRow {
  id: string
  slug: string
  name: string
  status: 'draft' | 'active' | 'archived'
  price: number
  category: { id: string; name: string; slug: string } | null
  variantCount: number
  mediaCount: number
}

interface ProductDetail {
  id?: string
  slug: string
  name: string
  categoryId: string
  description: string
  material: string
  purity: number | null
  badge: 'new' | null
  status: 'draft' | 'active' | 'archived'
  sortOrder: number
  attributes: Record<string, string[]>
  seoTitle: string
  seoDescription: string
  variants: Array<{ id?: string; label: string; sku: string; price: number; compareAt: number | null; weightG: number | null; heightIn: number | null; stockQty: number | null }>
  media: Array<{ mediaId: string; alt: string; role: 'studio' | 'on_model' | 'detail' }>
  collectionIds: string[]
}

const emptyProduct = (categoryId = ''): ProductDetail => ({
  slug: '',
  name: '',
  categoryId,
  description: '',
  material: '',
  purity: null,
  badge: null,
  status: 'draft',
  sortOrder: 0,
  attributes: {},
  seoTitle: '',
  seoDescription: '',
  variants: [{ label: 'Standard', sku: '', price: 999, compareAt: null, weightG: null, heightIn: null, stockQty: null }],
  media: [],
  collectionIds: [],
})

export function Products() {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [editing, setEditing] = useState<ProductDetail | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [error, setError] = useState('')

  const { data: list, isLoading } = useQuery({
    queryKey: ['products', q, statusFilter],
    queryFn: () => {
      const sp = new URLSearchParams({ limit: '100' })
      if (q) sp.set('q', q)
      if (statusFilter) sp.set('status', statusFilter)
      return api<{ items: ProductRow[]; total: number }>(`/products?${sp}`)
    },
  })

  const { data: cats } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<{ items: Array<{ id: string; name: string }> }>('/categories'),
  })

  const openEdit = async (id: string) => {
    const detail = await api<ProductDetail>(`/products/${id}`)
    setEditing(detail)
    setError('')
  }

  const save = async () => {
    if (!editing) return
    setError('')
    try {
      if (editing.id) {
        await api(`/products/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) })
      } else {
        await api('/products', { method: 'POST', body: JSON.stringify(editing) })
      }
      await qc.invalidateQueries({ queryKey: ['products'] })
      setEditing(null)
    } catch (err) {
      setError(message(err))
    }
  }

  const remove = async () => {
    if (!editing?.id || !window.confirm(`Delete ${editing.name}? This cannot be undone. (To hide it instead, set it to Draft.)`)) return
    try {
      await api(`/products/${editing.id}`, { method: 'DELETE' })
      await qc.invalidateQueries({ queryKey: ['products'] })
      setEditing(null)
    } catch (err) {
      setError(message(err))
    }
  }

  const importCsv = async (file: File | undefined) => {
    if (!file) return
    setError('')
    try {
      const csv = await file.text()
      const post = (dryRun: boolean) => api<{ results: Array<{ row: number; slug: string; action: string; message?: string }> }>('/products/import', { method: 'POST', body: JSON.stringify({ csv, dryRun }) })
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
    } catch (err) {
      setError(message(err))
    }
  }

  const bulkStatus = async (status: 'draft' | 'active' | 'archived') => {
    if (!selectedIds.length) return
    await api('/products/bulk', { method: 'POST', body: JSON.stringify({ ids: selectedIds, status }) })
    setSelectedIds([])
    await qc.invalidateQueries({ queryKey: ['products'] })
  }

  if (editing) {
    return (
      <div>
        <div className="adm-head">
          <h1>{editing.id ? `Edit: ${editing.name}` : 'New Product'}</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="adm-btn" onClick={() => setEditing(null)}>Cancel</button>
            {editing.id && <button type="button" className="adm-btn adm-btn--danger" onClick={remove}>Delete</button>}
            <button type="button" className="adm-btn adm-btn--primary" onClick={save}>Save Product</button>
          </div>
        </div>
        {error && <p style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error}</p>}
        <div className="adm-card">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="adm-field">
              <label>Name</label>
              <input className="adm-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Slug</label>
              <input className="adm-input" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Category</label>
              <select className="adm-select" value={editing.categoryId} onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}>
                {(cats?.items || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="adm-field">
              <label>Status</label>
              <select className="adm-select" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as ProductDetail['status'] })}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div className="adm-field">
            <label>Description</label>
            <textarea className="adm-textarea" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
          </div>
          <div className="adm-field">
            <label>Material</label>
            <input className="adm-input" value={editing.material} onChange={(e) => setEditing({ ...editing, material: e.target.value })} />
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-head">
            <h2>Variants</h2>
            <button
              type="button"
              className="adm-btn"
              onClick={() => setEditing({ ...editing, variants: [...editing.variants, { label: '', sku: '', price: 999, compareAt: null, weightG: null, heightIn: null, stockQty: null }] })}
            >
              + Add Variant
            </button>
          </div>
          <table className="adm-table">
            <thead>
              <tr><th>Label</th><th>SKU</th><th>Price (₹)</th><th>Compare At (₹)</th><th>Stock</th><th></th></tr>
            </thead>
            <tbody>
              {editing.variants.map((v, i) => (
                <tr key={i}>
                  <td><input className="adm-input" value={v.label} onChange={(e) => setEditing({ ...editing, variants: editing.variants.map((x, idx) => idx === i ? { ...x, label: e.target.value } : x) })} /></td>
                  <td><input className="adm-input" value={v.sku} onChange={(e) => setEditing({ ...editing, variants: editing.variants.map((x, idx) => idx === i ? { ...x, sku: e.target.value } : x) })} /></td>
                  <td><input type="number" className="adm-input" value={v.price} onChange={(e) => setEditing({ ...editing, variants: editing.variants.map((x, idx) => idx === i ? { ...x, price: Number(e.target.value) } : x) })} /></td>
                  <td><input type="number" className="adm-input" value={v.compareAt ?? ''} onChange={(e) => setEditing({ ...editing, variants: editing.variants.map((x, idx) => idx === i ? { ...x, compareAt: e.target.value === '' ? null : Number(e.target.value) } : x) })} /></td>
                  <td><input type="number" className="adm-input" value={v.stockQty ?? ''} placeholder="Untracked" onChange={(e) => setEditing({ ...editing, variants: editing.variants.map((x, idx) => idx === i ? { ...x, stockQty: e.target.value === '' ? null : Number(e.target.value) } : x) })} /></td>
                  <td><button type="button" className="adm-btn adm-btn--danger" onClick={() => setEditing({ ...editing, variants: editing.variants.filter((_, idx) => idx !== i) })}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="adm-card">
          <div className="adm-head">
            <h2>Media ({editing.media.length})</h2>
            <button type="button" className="adm-btn" onClick={() => setPickerOpen(true)}>+ Add Photo</button>
          </div>
          {editing.media.map((m, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
              <select className="adm-select" style={{ width: 140 }} value={m.role} onChange={(e) => setEditing({ ...editing, media: editing.media.map((x, idx) => idx === i ? { ...x, role: e.target.value as 'studio' | 'on_model' | 'detail' } : x) })}>
                <option value="studio">Studio</option>
                <option value="on_model">On Model</option>
                <option value="detail">Detail</option>
              </select>
              <input className="adm-input" value={m.alt} placeholder="Alt text" onChange={(e) => setEditing({ ...editing, media: editing.media.map((x, idx) => idx === i ? { ...x, alt: e.target.value } : x) })} />
              <button type="button" className="adm-btn adm-btn--danger" onClick={() => setEditing({ ...editing, media: editing.media.filter((_, idx) => idx !== i) })}>Remove</button>
            </div>
          ))}
        </div>

        <MediaPickerModal
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={(item) => setEditing({ ...editing, media: [...editing.media, { mediaId: item.id, alt: item.altDefault || editing.name, role: 'studio' }] })}
        />
      </div>
    )
  }

  return (
    <div>
      <div className="adm-head">
        <h1>Products</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <a href="/api/admin/products/export" className="adm-btn">Export CSV</a>
          <label className="adm-btn">
            Import CSV
            <input type="file" accept=".csv,text/csv" hidden onChange={(e) => { void importCsv(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <button type="button" className="adm-btn adm-btn--primary" onClick={() => setEditing(emptyProduct(cats?.items?.[0]?.id || ''))}>
            + New Product
          </button>
        </div>
      </div>

      {error && <p role="alert" style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error}</p>}
      <div className="adm-card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input className="adm-input" style={{ maxWidth: 260 }} placeholder="Search products..." value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="adm-select" style={{ maxWidth: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        {selectedIds.length > 0 && (
          <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
            <button type="button" className="adm-btn" onClick={() => bulkStatus('active')}>Set Active ({selectedIds.length})</button>
            <button type="button" className="adm-btn" onClick={() => bulkStatus('draft')}>Set Draft</button>
          </div>
        )}
      </div>

      <div className="adm-card">
        {isLoading ? (
          <p>Loading...</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th></th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {(list?.items || []).map((p) => (
                <tr key={p.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => setSelectedIds((prev) => prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id])}
                    />
                  </td>
                  <td><strong>{p.name}</strong><div className="adm-help">/{p.slug}</div></td>
                  <td>{p.category?.name || '—'}</td>
                  <td>₹{p.price.toLocaleString('en-IN')}</td>
                  <td><span className={`adm-badge adm-badge--${p.status}`}>{p.status}</span></td>
                  <td><button type="button" className="adm-btn" onClick={() => openEdit(p.id)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
