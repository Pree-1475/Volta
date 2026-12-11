import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchMedia, uploadMedia, type MediaItem } from './media'

interface Props {
  open: boolean
  onClose: () => void
  onSelect: (item: MediaItem) => void
}

export function MediaPickerModal({ open, onClose, onSelect }: Props) {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const { data } = useQuery({
    queryKey: ['media', q],
    queryFn: () => fetchMedia(q, 60),
    enabled: open,
  })

  if (!open) return null

  const onUpload = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const created = await uploadMedia(file)
      await qc.invalidateQueries({ queryKey: ['media'] })
      onSelect(created)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Select media">
      <div className="adm-modal">
        <div className="adm-head">
          <h2>Media Library</h2>
          <button type="button" className="adm-btn" onClick={onClose}>Close</button>
        </div>
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <input
            type="search"
            className="adm-input"
            placeholder="Search media..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <label className="adm-btn adm-btn--primary" style={{ flexShrink: 0 }}>
            {uploading ? 'Uploading...' : 'Upload Image'}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => onUpload(e.target.files)} disabled={uploading} />
          </label>
        </div>
        {error && <p role="alert" style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12 }}>
          {(data?.items || []).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onSelect(m)
                onClose()
              }}
              style={{ border: '1px solid var(--color-hairline)', borderRadius: 6, padding: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
            >
              <img src={m.thumbUrl} alt={m.altDefault} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 4 }} />
              <div style={{ fontSize: 11, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.filename}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
