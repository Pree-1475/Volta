import { Field } from './Field'
import type { FieldProps } from './types'

export function TextField({ spec, value, set }: FieldProps) {
  return (
    <Field label={spec.label} hint={spec.hint}>
      {(id) => <input id={id} type="text" className="adm-input" placeholder={spec.type === 'link' ? '/collections/rings' : ''} value={String(value ?? '')} onChange={(e) => set(e.target.value)} />}
    </Field>
  )
}

export function NumberField({ spec, value, set }: FieldProps) {
  return (
    <Field label={spec.label} hint={spec.hint}>
      {(id) => <input id={id} type="number" className="adm-input" value={value === undefined || value === null ? '' : Number(value)} onChange={(e) => set(e.target.value === '' ? null : Number(e.target.value))} />}
    </Field>
  )
}

export function BoolField({ spec, value, set }: FieldProps) {
  return (
    <div className="adm-field">
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => set(e.target.checked)} />
        <span>{spec.label}</span>
      </label>
      {spec.hint && <span className="adm-help">{spec.hint}</span>}
    </div>
  )
}

export function TextareaField({ spec, value, set }: FieldProps) {
  return (
    <Field label={spec.label} hint={spec.hint}>
      {(id) => <textarea id={id} className="adm-textarea" value={String(value ?? '')} onChange={(e) => set(e.target.value)} />}
    </Field>
  )
}

const FORMAT_BUTTONS = [['B', '**bold**'], ['I', '*italic*'], ['Link', '[link](/collections)'], ['List', '\n- item']] as const

export function RichField({ spec, value, set }: FieldProps) {
  return (
    <Field label={spec.label} hint="Supports **bold**, *italic*, [text](url), and - bullet lists.">
      {(id) => (
        <>
          <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
            {FORMAT_BUTTONS.map(([name, token]) => (
              <button key={name} type="button" className="adm-btn" onClick={() => set(`${String(value ?? '')}${token}`)}>{name}</button>
            ))}
          </div>
          <textarea id={id} className="adm-textarea" value={String(value ?? '')} onChange={(e) => set(e.target.value)} />
        </>
      )}
    </Field>
  )
}

export function SelectField({ spec, value, set, ctx }: FieldProps) {
  const options = spec.type === 'select' ? spec.options ?? [] : ctx.options[spec.type as 'productRef' | 'collectionRef' | 'categoryRef']
  return (
    <Field label={spec.label} hint={spec.hint}>
      {(id) => (
        <select id={id} className="adm-select" value={String(value ?? '')} onChange={(e) => set(e.target.value)}>
          <option value="">Select...</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  )
}
