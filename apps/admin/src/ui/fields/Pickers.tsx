import type { FieldProps, ImageRef } from './types'

/** Pick several products or categories by toggling chips. */
export function MultiPickField({ spec, value, set, ctx }: FieldProps) {
  const selected = Array.isArray(value) ? (value as string[]) : []
  const options = ctx.options[spec.type === 'productList' ? 'productRef' : 'categoryRef']
  return (
    <fieldset className="adm-field" style={{ border: 0, padding: 0 }}>
      <legend style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>{spec.label}</legend>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {options.map((o) => {
          const on = selected.includes(o.value)
          return (
            <label key={o.value} className="adm-badge" style={{ cursor: 'pointer', background: on ? 'var(--color-ink)' : undefined, color: on ? '#fff' : undefined }}>
              <input type="checkbox" hidden checked={on} onChange={() => set(on ? selected.filter((x) => x !== o.value) : [...selected, o.value])} />
              {o.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function ImageField({ spec, value, set, ctx }: FieldProps) {
  const img = (value as ImageRef | null) || null
  return (
    <div className="adm-field">
      <span style={{ fontSize: 12, fontWeight: 500 }}>{spec.label}</span>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button type="button" className="adm-btn" onClick={() => ctx.pickImage(spec.key, false)}>{img?.mediaId ? 'Change Image' : 'Choose Image'}</button>
        {img?.mediaId && (
          <>
            <input type="text" className="adm-input" aria-label={`${spec.label} alt text`} placeholder="Alt text" value={img.alt || ''} onChange={(e) => set({ ...img, alt: e.target.value })} />
            <button type="button" className="adm-btn adm-btn--danger" onClick={() => set(null)}>Clear</button>
          </>
        )}
      </div>
    </div>
  )
}

export function ImageListField({ spec, value, set, ctx }: FieldProps) {
  const items = Array.isArray(value) ? (value as ImageRef[]) : []
  return (
    <div className="adm-field">
      <span style={{ fontSize: 12, fontWeight: 500 }}>{spec.label} ({items.length})</span>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
        {items.map((item, i) => (
          <div key={i} className="adm-badge" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span>{item.alt || item.mediaId.slice(0, 8)}</span>
            <button type="button" aria-label={`Remove ${item.alt || 'image'}`} onClick={() => set(items.filter((_, j) => j !== i))} style={{ border: 0, background: 'none', cursor: 'pointer' }}>×</button>
          </div>
        ))}
      </div>
      <button type="button" className="adm-btn" onClick={() => ctx.pickImage(spec.key, true)}>+ Add Image</button>
    </div>
  )
}
