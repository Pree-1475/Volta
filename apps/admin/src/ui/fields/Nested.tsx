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
  if (spec.type !== 'list') return null
  const items = Array.isArray(value) ? (value as Array<Record<string, unknown>>) : []
  const canAdd = spec.max === undefined || items.length < spec.max
  const canRemove = items.length > (spec.min ?? 0)
  const titleOf = (item: Record<string, unknown>, i: number) => {
    const t = spec.itemTitleKey ? item[spec.itemTitleKey] : ''
    return `${spec.itemLabel} ${i + 1}${typeof t === 'string' && t ? ` — ${t}` : ''}`
  }
  return (
    <fieldset className="adm-field" style={{ border: 0, padding: 0 }}>
      <legend style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>{spec.label}</legend>
      {spec.hint && <span className="adm-help">{spec.hint}</span>}
      {items.map((item, i) => (
        <div key={i} className="adm-card" style={{ padding: 12, marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="adm-help">{titleOf(item, i)}</span>
            {canRemove && <button type="button" className="adm-btn adm-btn--danger" onClick={() => set(items.filter((_, j) => j !== i))}>Remove</button>}
          </div>
          <FieldRenderer fields={spec.fields} value={item} onChange={(next) => set(items.map((x, j) => (j === i ? next : x)))} {...nestedProps(ctx)} />
        </div>
      ))}
      {canAdd && <button type="button" className="adm-btn" onClick={() => set([...items, spec.newItem()])}>+ Add {spec.itemLabel}</button>}
    </fieldset>
  )
}
