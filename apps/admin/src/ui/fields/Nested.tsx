import { useState } from 'react'
import { FieldRenderer } from '../FieldRenderer'
import type { FieldProps } from './types'

/** Reference options flow down to nested forms as the plain lists FieldRenderer expects. */
const nestedProps = (ctx: FieldProps['ctx']) => ({
  products: ctx.options.productRef.map((o) => ({ id: o.value, name: o.label })),
  collections: ctx.options.collectionRef.map((o) => ({ slug: o.value, title: o.label })),
  categories: ctx.options.categoryRef.map((o) => ({ slug: o.value, name: o.label })),
})

export function GroupField({ spec, value, set, ctx }: FieldProps) {
  if (spec.type !== 'group') return null
  return (
    <fieldset className="adm-card" style={{ padding: 14 }}>
      <legend style={{ fontSize: 12, fontWeight: 600, padding: '0 6px' }}>{spec.label}</legend>
      <FieldRenderer fields={spec.fields} value={(value as Record<string, unknown>) || {}} onChange={set} {...nestedProps(ctx)} />
    </fieldset>
  )
}

export function ListField({ spec, value, set, ctx }: FieldProps) {
  const items = Array.isArray(value) ? (value as Array<Record<string, unknown>>) : []
  // A single item starts open; longer lists start collapsed so they stay scannable. New items open straight away.
  const [open, setOpen] = useState<Set<number>>(() => new Set(items.length === 1 ? [0] : []))
  if (spec.type !== 'list') return null
  const canAdd = spec.max === undefined || items.length < spec.max
  const canRemove = items.length > (spec.min ?? 0)
  const toggle = (i: number) => setOpen((o) => { const n = new Set(o); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const heading = (item: Record<string, unknown>, i: number) => {
    const t = spec.itemTitleKey ? item[spec.itemTitleKey] : ''
    return { n: `${spec.itemLabel} ${i + 1}`, title: typeof t === 'string' ? t : '' }
  }
  return (
    <fieldset className="adm-field" style={{ border: 0, padding: 0 }}>
      <legend style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>{spec.label}</legend>
      {spec.hint && <span className="adm-help" style={{ display: 'block', marginBottom: 6 }}>{spec.hint}</span>}
      {items.map((item, i) => {
        const h = heading(item, i)
        const isOpen = open.has(i)
        return (
          <div key={i} className="adm-item">
            <div className="adm-item__bar">
              <button type="button" className="adm-item__toggle" aria-expanded={isOpen} onClick={() => toggle(i)}>
                <span className="adm-item__chev" aria-hidden>▸</span>
                <span><strong>{h.n}</strong>{h.title && <span className="adm-help"> — {h.title}</span>}</span>
              </button>
              {canRemove && <button type="button" className="adm-btn adm-btn--danger" aria-label={`Remove ${h.n}`} onClick={() => { set(items.filter((_, j) => j !== i)); setOpen(new Set()) }}>Remove</button>}
            </div>
            {isOpen && (
              <div className="adm-item__body">
                <FieldRenderer fields={spec.fields} value={item} onChange={(next) => set(items.map((x, j) => (j === i ? next : x)))} {...nestedProps(ctx)} />
              </div>
            )}
          </div>
        )
      })}
      {canAdd && <button type="button" className="adm-btn" onClick={() => { setOpen((o) => new Set(o).add(items.length)); set([...items, spec.newItem()]) }}>+ Add {spec.itemLabel}</button>}
    </fieldset>
  )
}
