import { useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { FieldSpec } from '@volta/shared'
import { api, ApiClientError } from '../api/client'
import { FieldRenderer } from '../ui/FieldRenderer'

export type Row = Record<string, unknown>

export interface ResourceConfig {
  title: string
  singular: string
  /** API path, e.g. "/categories". */
  path: string
  /** Property that identifies a row in the URL. Defaults to "id". */
  idKey?: string
  columns: Array<{ label: string; cell: (row: Row) => ReactNode }>
  fields: FieldSpec[]
  blank: Row
  /** Fields that cannot change after the row is created. */
  lockedOnEdit?: string[]
  /** The list only has a summary, so load the whole record before editing. */
  detail?: boolean
  /** Turns a saved row into form values (e.g. an image id into an image reference). */
  toForm?: (row: Row) => Row
  /** Turns form values into the request body. */
  toBody?: (form: Row) => Row
  /** Show products as choices (collections pick products). */
  needsProducts?: boolean
}

export const message = (err: unknown) => {
  if (!(err instanceof ApiClientError)) return 'Something went wrong'
  const fields = Object.entries(err.fields ?? {}).map(([k, v]) => `${k}: ${v}`)
  return fields.length ? `${err.message} — ${fields.join('; ')}` : err.message
}

export function Resource({ config }: { config: ResourceConfig }) {
  const { title, singular, path, idKey = 'id', columns, fields, blank, lockedOnEdit = [], detail, toForm = (r) => r, toBody = (f) => f } = config
  const qc = useQueryClient()
  const [editing, setEditing] = useState<{ form: Row; isNew: boolean } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const list = useQuery({ queryKey: [path], queryFn: () => api<{ items: Row[] }>(path) })
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<{ items: Array<{ slug: string; name: string }> }>('/categories') })
  const products = useQuery({ queryKey: ['product-choices'], queryFn: () => api<{ items: Array<{ id: string; name: string }> }>('/products?limit=200'), enabled: !!config.needsProducts })

  const attempt = async (action: () => Promise<unknown>) => {
    setError('')
    setBusy(true)
    try {
      await action()
      await qc.invalidateQueries({ queryKey: [path] })
      return true
    } catch (err) {
      setError(message(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  const open = async (row: Row) => {
    setError('')
    try {
      const full = detail ? await api<Row>(`${path}/${row[idKey]}`) : row
      setEditing({ form: toForm(full), isNew: false })
    } catch (err) {
      setError(message(err))
    }
  }

  const save = async () => {
    if (!editing) return
    const { form, isNew } = editing
    const done = await attempt(() => api(isNew ? path : `${path}/${form[idKey]}`, { method: isNew ? 'POST' : 'PUT', body: JSON.stringify(toBody(form)) }))
    if (done) setEditing(null)
  }

  const remove = async () => {
    if (!editing || editing.isNew || !window.confirm(`Delete this ${singular}? This cannot be undone.`)) return
    const done = await attempt(() => api(`${path}/${editing.form[idKey]}`, { method: 'DELETE' }))
    if (done) setEditing(null)
  }

  if (editing) {
    return (
      <div>
        <div className="adm-head">
          <h1>{editing.isNew ? `New ${singular}` : `Edit ${singular}`}</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="adm-btn" onClick={() => { setEditing(null); setError('') }}>Cancel</button>
            {!editing.isNew && <button type="button" className="adm-btn adm-btn--danger" disabled={busy} onClick={remove}>Delete</button>}
            <button type="button" className="adm-btn adm-btn--primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
        {error && <p role="alert" style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error}</p>}
        <div className="adm-card">
          <FieldRenderer
            fields={editing.isNew ? fields : fields.filter((f) => !lockedOnEdit.includes(f.key))}
            value={editing.form}
            onChange={(form) => setEditing({ ...editing, form })}
            categories={categories.data?.items}
            products={products.data?.items}
          />
        </div>
      </div>
    )
  }

  const rows = list.data?.items ?? []
  return (
    <div>
      <div className="adm-head">
        <h1>{title}</h1>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => { setError(''); setEditing({ form: blank, isNew: true }) }}>+ New {singular}</button>
      </div>
      {error && <p role="alert" style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error}</p>}
      <div className="adm-card">
        {!list.isLoading && rows.length === 0 ? (
          <p className="adm-help">Nothing here yet.</p>
        ) : (
          <table className="adm-table">
            <thead><tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}<th></th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={String(row[idKey])}>
                  {columns.map((c) => <td key={c.label}>{c.cell(row)}</td>)}
                  <td><button type="button" className="adm-btn" onClick={() => void open(row)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
