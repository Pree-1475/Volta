import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { MediaItem } from '../ui/MediaPickerModal'

export function Categories() {
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<{ items: Array<{ id: string; slug: string; name: string; status: string; sortOrder: number }> }>('/categories'),
  })
  return (
    <div>
      <div className="adm-head"><h1>Categories</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Name</th><th>Slug</th><th>Status</th><th>Order</th></tr></thead>
          <tbody>
            {(data?.items || []).map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong></td>
                <td>/{c.slug}</td>
                <td><span className={`adm-badge adm-badge--${c.status}`}>{c.status}</span></td>
                <td>{c.sortOrder}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Collections() {
  const { data } = useQuery({
    queryKey: ['collections'],
    queryFn: () => api<{ items: Array<{ id: string; slug: string; title: string; type: string; status: string; filterable: boolean }> }>('/collections'),
  })
  return (
    <div>
      <div className="adm-head"><h1>Collections</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Title</th><th>Slug</th><th>Type</th><th>Filterable</th><th>Status</th></tr></thead>
          <tbody>
            {(data?.items || []).map((c) => (
              <tr key={c.id}>
                <td><strong>{c.title}</strong></td>
                <td>/{c.slug}</td>
                <td>{c.type}</td>
                <td>{c.filterable ? 'Yes' : 'No'}</td>
                <td><span className={`adm-badge adm-badge--${c.status}`}>{c.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Filters() {
  const { data } = useQuery({
    queryKey: ['filters'],
    queryFn: () => api<{ items: Array<{ key: string; title: string; options: string[] }> }>('/filters'),
  })
  return (
    <div>
      <div className="adm-head"><h1>Filters</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Key</th><th>Title</th><th>Options</th></tr></thead>
          <tbody>
            {(data?.items || []).map((f) => (
              <tr key={f.key}>
                <td><strong>{f.key}</strong></td>
                <td>{f.title}</td>
                <td>{f.options.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function MediaLibrary() {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  const { data } = useQuery({
    queryKey: ['media', q],
    queryFn: () => api<{ items: MediaItem[] }>(`/media?q=${encodeURIComponent(q)}&limit=100`),
  })

  const onUpload = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    await api('/media', { method: 'POST', body: fd })
    await qc.invalidateQueries({ queryKey: ['media'] })
  }

  const remove = async (id: string) => {
    setError('')
    try {
      await api(`/media/${id}`, { method: 'DELETE' })
      await qc.invalidateQueries({ queryKey: ['media'] })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete media')
    }
  }

  return (
    <div>
      <div className="adm-head">
        <h1>Media Library</h1>
        <label className="adm-btn adm-btn--primary">
          Upload Image
          <input type="file" accept="image/*" hidden onChange={(e) => onUpload(e.target.files)} />
        </label>
      </div>
      {error && <p style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error}</p>}
      <div className="adm-card">
        <input className="adm-input" style={{ maxWidth: 300, marginBottom: 16 }} placeholder="Search media..." value={q} onChange={(e) => setQ(e.target.value)} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 14 }}>
          {(data?.items || []).map((m) => (
            <div key={m.id} style={{ border: '1px solid var(--color-hairline)', borderRadius: 6, padding: 8 }}>
              <img src={m.src} alt={m.altDefault} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 4 }} />
              <div style={{ fontSize: 12, marginTop: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.filename}</div>
              <button type="button" className="adm-btn adm-btn--danger" style={{ marginTop: 6, width: '100%', justifyContent: 'center' }} onClick={() => remove(m.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
