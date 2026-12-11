import { useState } from 'react'
import type { FieldSpec } from '@volta/shared'
import { MediaPickerModal } from './MediaPickerModal'

interface Props {
  fields: FieldSpec[]
  value: Record<string, unknown>
  onChange: (next: Record<string, unknown>) => void
  products?: Array<{ id: string; name: string; slug: string }>
  collections?: Array<{ id: string; title: string; slug: string }>
  categories?: Array<{ id: string; name: string; slug: string }>
}

export function FieldRenderer({ fields, value, onChange, products = [], collections = [], categories = [] }: Props) {
  const [pickerTarget, setPickerTarget] = useState<{ key: string; multi?: boolean } | null>(null)

  const set = (key: string, val: unknown) => onChange({ ...value, [key]: val })

  return (
    <div>
      {fields.map((f) => {
        if (f.showIf && value[f.showIf.key] !== f.showIf.equals) return null
        const val = value[f.key]

        if (f.type === 'bool') {
          return (
            <div key={f.key} className="adm-field">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={Boolean(val)} onChange={(e) => set(f.key, e.target.checked)} />
                <span>{f.label}</span>
              </label>
              {f.hint && <span className="adm-help">{f.hint}</span>}
            </div>
          )
        }

        if (f.type === 'number') {
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label}</label>
              <input
                type="number"
                className="adm-input"
                value={val === undefined || val === null ? '' : Number(val)}
                onChange={(e) => set(f.key, e.target.value === '' ? null : Number(e.target.value))}
              />
              {f.hint && <span className="adm-help">{f.hint}</span>}
            </div>
          )
        }

        if (f.type === 'textarea') {
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label}</label>
              <textarea className="adm-textarea" value={String(val ?? '')} onChange={(e) => set(f.key, e.target.value)} />
              {f.hint && <span className="adm-help">{f.hint}</span>}
            </div>
          )
        }

        if (f.type === 'rich') {
          const insertToken = (tok: string) => set(f.key, `${String(val ?? '')}${tok}`)
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label}</label>
              <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                <button type="button" className="adm-btn" onClick={() => insertToken('**bold**')}>B</button>
                <button type="button" className="adm-btn" onClick={() => insertToken('*italic*')}>I</button>
                <button type="button" className="adm-btn" onClick={() => insertToken('[link](/collections)')}>Link</button>
                <button type="button" className="adm-btn" onClick={() => insertToken('\n- item')}>List</button>
              </div>
              <textarea className="adm-textarea" value={String(val ?? '')} onChange={(e) => set(f.key, e.target.value)} />
              <span className="adm-help">Supports **bold**, *italic*, [text](url), and - bullet lists.</span>
            </div>
          )
        }

        if (f.type === 'select') {
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label}</label>
              <select className="adm-select" value={String(val ?? '')} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">Select...</option>
                {(f.options || []).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          )
        }

        if (f.type === 'productRef' || f.type === 'collectionRef' || f.type === 'categoryRef') {
          const opts =
            f.type === 'productRef'
              ? products.map((p) => ({ value: p.id, label: p.name }))
              : f.type === 'collectionRef'
                ? collections.map((c) => ({ value: c.slug, label: c.title }))
                : categories.map((c) => ({ value: c.slug, label: c.name }))
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label}</label>
              <select className="adm-select" value={String(val ?? '')} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">Select...</option>
                {opts.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          )
        }

        if (f.type === 'productList' || f.type === 'categoryList') {
          const arr = Array.isArray(val) ? (val as string[]) : []
          const opts =
            f.type === 'productList'
              ? products.map((p) => ({ value: p.id, label: p.name }))
              : categories.map((c) => ({ value: c.slug, label: c.name }))
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label}</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {opts.map((o) => {
                  const checked = arr.includes(o.value)
                  return (
                    <label key={o.value} className="adm-badge" style={{ cursor: 'pointer', background: checked ? 'var(--color-ink)' : undefined, color: checked ? '#fff' : undefined }}>
                      <input
                        type="checkbox"
                        hidden
                        checked={checked}
                        onChange={() => set(f.key, checked ? arr.filter((x) => x !== o.value) : [...arr, o.value])}
                      />
                      {o.label}
                    </label>
                  )
                })}
              </div>
            </div>
          )
        }

        if (f.type === 'image') {
          const img = (val as { mediaId?: string; alt?: string } | null) || null
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label}</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button type="button" className="adm-btn" onClick={() => setPickerTarget({ key: f.key })}>
                  {img?.mediaId ? 'Change Image' : 'Choose Image'}
                </button>
                {img?.mediaId && (
                  <>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Alt text"
                      value={img.alt || ''}
                      onChange={(e) => set(f.key, { ...img, alt: e.target.value })}
                    />
                    <button type="button" className="adm-btn adm-btn--danger" onClick={() => set(f.key, null)}>Clear</button>
                  </>
                )}
              </div>
            </div>
          )
        }

        if (f.type === 'imageList') {
          const arr = Array.isArray(val) ? (val as Array<{ mediaId: string; alt: string }>) : []
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label} ({arr.length})</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                {arr.map((item, idx) => (
                  <div key={idx} className="adm-badge" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span>{item.alt || item.mediaId.slice(0, 8)}</span>
                    <button type="button" onClick={() => set(f.key, arr.filter((_, i) => i !== idx))} style={{ border: 0, background: 'none', cursor: 'pointer' }}>×</button>
                  </div>
                ))}
              </div>
              <button type="button" className="adm-btn" onClick={() => setPickerTarget({ key: f.key, multi: true })}>+ Add Image</button>
            </div>
          )
        }

        if (f.type === 'group' && f.fields) {
          const obj = (val as Record<string, unknown>) || {}
          return (
            <fieldset key={f.key} className="adm-card" style={{ padding: 14 }}>
              <legend style={{ fontSize: 12, fontWeight: 600, padding: '0 6px' }}>{f.label}</legend>
              <FieldRenderer
                fields={f.fields}
                value={obj}
                onChange={(next) => set(f.key, next)}
                products={products}
                collections={collections}
                categories={categories}
              />
            </fieldset>
          )
        }

        if (f.type === 'list' && f.fields) {
          const arr = Array.isArray(val) ? (val as Array<Record<string, unknown>>) : []
          return (
            <div key={f.key} className="adm-field">
              <label>{f.label}</label>
              {arr.map((item, idx) => (
                <div key={idx} className="adm-card" style={{ padding: 12, marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="adm-help">Item {idx + 1}</span>
                    <button type="button" className="adm-btn adm-btn--danger" onClick={() => set(f.key, arr.filter((_, i) => i !== idx))}>Remove</button>
                  </div>
                  <FieldRenderer
                    fields={f.fields!}
                    value={item}
                    onChange={(next) => set(f.key, arr.map((x, i) => (i === idx ? next : x)))}
                    products={products}
                    collections={collections}
                    categories={categories}
                  />
                </div>
              ))}
              <button type="button" className="adm-btn" onClick={() => set(f.key, [...arr, {}])}>+ Add {f.label}</button>
            </div>
          )
        }

        // text or link
        return (
          <div key={f.key} className="adm-field">
            <label>{f.label}</label>
            <input
              type="text"
              className="adm-input"
              placeholder={f.type === 'link' ? '/collections/rings' : ''}
              value={String(val ?? '')}
              onChange={(e) => set(f.key, e.target.value)}
            />
            {f.hint && <span className="adm-help">{f.hint}</span>}
          </div>
        )
      })}

      <MediaPickerModal
        open={!!pickerTarget}
        onClose={() => setPickerTarget(null)}
        onSelect={(item) => {
          if (!pickerTarget) return
          if (pickerTarget.multi) {
            const prev = Array.isArray(value[pickerTarget.key]) ? (value[pickerTarget.key] as Array<{ mediaId: string; alt: string }>) : []
            set(pickerTarget.key, [...prev, { mediaId: item.id, alt: item.altDefault || '' }])
          } else {
            set(pickerTarget.key, { mediaId: item.id, alt: item.altDefault || '' })
          }
        }}
      />
    </div>
  )
}
