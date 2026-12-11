import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { fetchMedia, fileSize, uploadMedia, type MediaItem } from '../ui/media'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'

const PAGE = 48

export function MediaLibrary() {
  const qc = useQueryClient()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const { data, isLoading } = useQuery({ queryKey: ['media', search, limit], queryFn: () => fetchMedia(search, limit) })
  const items = data?.items ?? []

  const refresh = () => qc.invalidateQueries({ queryKey: ['media'] })
  const run = async (action: () => Promise<unknown>, done?: string) => {
    setError('')
    try {
      await action()
      await refresh()
      if (done) toast(done)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(true)
    for (const file of Array.from(files)) await run(() => uploadMedia(file), `${file.name} uploaded`)
    setUploading(false)
  }

  const saveAlt = (item: MediaItem, alt: string) => {
    if (alt.trim() !== item.altDefault) void run(() => api(`/media/${item.id}`, { method: 'PATCH', body: JSON.stringify({ altDefault: alt }) }), 'Description saved')
  }

  const remove = (item: MediaItem) => {
    if (window.confirm(`Delete ${item.filename}? This cannot be undone.`)) void run(() => api(`/media/${item.id}`, { method: 'DELETE' }), 'Image deleted')
  }

  return (
    <div>
      <PageHeader title="Media library" lede="Every photo used on the shop. Upload once, then pick it in products, categories and pages. A good description helps people using screen readers and helps Google.">
        <label className="adm-btn adm-btn--primary">
          {uploading ? 'Uploading…' : 'Upload Images'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden disabled={uploading} onChange={(e) => { void upload(e.target.files); e.target.value = '' }} />
        </label>
      </PageHeader>
      {error && <p role="alert" className="adm-error">{error}</p>}
      <div className="adm-card">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
          <input type="search" className="adm-input" style={{ maxWidth: 300 }} placeholder="Search by name or description…" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(PAGE) }} />
          <span className="adm-help">{data ? `${data.total} image${data.total === 1 ? '' : 's'}` : ''}</span>
        </div>
        {!isLoading && items.length === 0 && <p className="adm-help">{search ? 'No images match that search.' : 'No images yet. Upload your first one.'}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 14 }}>
          {items.map((m) => (
            <div key={m.id} style={{ border: '1px solid var(--color-hairline)', borderRadius: 6, padding: 8 }}>
              <img src={m.thumbUrl} alt={m.altDefault} loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 4, background: 'var(--color-hairline)' }} />
              <div title={m.filename} style={{ fontSize: 12, marginTop: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.filename}</div>
              <div className="adm-help" style={{ fontSize: 11 }}>{m.width} × {m.height} · {fileSize(m.bytes)}</div>
              <input
                key={m.altDefault}
                className="adm-input"
                style={{ marginTop: 6 }}
                aria-label={`Description of ${m.filename}`}
                placeholder="Description (alt text)"
                defaultValue={m.altDefault}
                onBlur={(e) => saveAlt(m, e.target.value)}
              />
              <button type="button" className="adm-btn adm-btn--danger" style={{ marginTop: 6, width: '100%', justifyContent: 'center' }} onClick={() => remove(m)}>Delete</button>
            </div>
          ))}
        </div>
        {data && data.total > items.length && (
          <button type="button" className="adm-btn" style={{ marginTop: 16 }} onClick={() => setLimit(limit + PAGE)}>Show more ({data.total - items.length} left)</button>
        )}
      </div>
    </div>
  )
}
