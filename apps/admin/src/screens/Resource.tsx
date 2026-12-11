import { useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { FieldSpec } from '@volta/shared'
import { api, ApiClientError } from '../api/client'
import { FieldRenderer } from '../ui/FieldRenderer'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'
import { useUnsaved } from '../ui/useUnsaved'

export type Row = Record<string, unknown>

export interface ResourceConfig {
  title: string
  singular: string
  /** API path, e.g. "/categories". */
  path: string
  /** Property that identifies a row in the URL. Defaults to "id". */
  idKey?: string
  columns: Array<{ label: string; cell: (row: Row) => ReactNode }>
  /** The edit form, as titled cards. */
  sections: Array<{ title: string; lede?: string; fields: FieldSpec[] }>
  blank: Row
  /** Fields that cannot change after the row is created. */
  lockedOnEdit?: string[]
  /** The list only has a summary, so load the whole record before editing. */
  detail?: boolean
  /** Turns a saved row into form values (e.g. an image id into an image reference). */
  toForm?: (row: Row) => Row
  /** Turns form values into the request body. */
  toBody?: (form: Row) => Row
  /** One line saying what this list controls on the shop. */
  lede: string
  /** Show products as choices (collections pick products). */
  needsProducts?: boolean
}

export const message = (err: unknown) => {
  if (!(err instanceof ApiClientError)) return 'Something went wrong'
  const fields = Object.entries(err.fields ?? {}).map(([k, v]) => `${k}: ${v}`)
  return fields.length ? `${err.message} — ${fields.join('; ')}` : err.message
}

export function Resource({ config }: { config: ResourceConfig }) {
  const { title, singular, path, idKey = 'id', columns, sections, blank, lockedOnEdit = [], detail, toForm = (r) => r, toBody = (f) => f } = config
  const qc = useQueryClient()
  const toast = useToast()
  const [editing, setEditing] = useState<{ form: Row; isNew: boolean } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const unsaved = useUnsaved(editing?.form, !!editing)

  const list = useQuery({ queryKey: [path], queryFn: () => api<{ items: Row[] }>(path) })
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<{ items: Array<{ slug: string; name: string }> }>('/categories') })
  const products = useQuery({ queryKey: ['product-choices'], queryFn: () => api<{ items: Array<{ id: string; name: string }> }>('/products?limit=200'), enabled: !!config.needsProducts })

  const attempt = async (action: () => Promise<unknown>, done: string) => {
    setError('')
    setBusy(true)
    try {
      await action()
      await qc.invalidateQueries({ queryKey: [path] })
      toast(done)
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
    const done = await attempt(() => api(isNew ? path : `${path}/${form[idKey]}`, { method: isNew ? 'POST' : 'PUT', body: JSON.stringify(toBody(form)) }), `${singular[0]!.toUpperCase()}${singular.slice(1)} saved`)
    if (done) setEditing(null)
  }

  const remove = async () => {
    if (!editing || editing.isNew || !window.confirm(`Delete this ${singular}? This cannot be undone.`)) return
    const done = await attempt(() => api(`${path}/${editing.form[idKey]}`, { method: 'DELETE' }), `${singular[0]!.toUpperCase()}${singular.slice(1)} deleted`)
    if (done) setEditing(null)
  }

  const leave = () => { if (unsaved.confirmLeave()) { setEditing(null); setError('') } }

  if (editing) {
    return (
      <div>
        <PageHeader title={editing.isNew ? `New ${singular}` : `Edit ${singular}`} lede={config.lede} back={{ label: title, onClick: leave }}>
          <button type="button" className="adm-btn" onClick={leave}>Cancel</button>
          {!editing.isNew && <button type="button" className="adm-btn adm-btn--danger" disabled={busy} onClick={remove}>Delete</button>}
          <button type="button" className="adm-btn adm-btn--primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
        </PageHeader>
        {error && <p role="alert" className="adm-error">{error}</p>}
        {sections.map((section) => {
          const fields = editing.isNew ? section.fields : section.fields.filter((f) => !lockedOnEdit.includes(f.key))
          if (fields.length === 0) return null
          return (
            <section key={section.title} className="adm-card">
              <h2>{section.title}</h2>
              {section.lede && <p className="adm-lede">{section.lede}</p>}
              <FieldRenderer fields={fields} value={editing.form} onChange={(form) => setEditing({ ...editing, form })} categories={categories.data?.items} products={products.data?.items} />
            </section>
          )
        })}
      </div>
    )
  }

  const rows = list.data?.items ?? []
  return (
    <div>
      <PageHeader title={title} lede={config.lede}>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => { setError(''); setEditing({ form: blank, isNew: true }) }}>+ New {singular}</button>
      </PageHeader>
      {error && <p role="alert" className="adm-error">{error}</p>}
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
