import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'
import { useUnsaved } from '../ui/useUnsaved'
import { message } from './Resource'

interface Cat { id: string; name: string; status: string }
interface Group { key: string; id?: string; name: string; categories: Cat[] }
interface Arrangement { groups: Array<{ id: string; name: string; categories: Cat[] }>; ungrouped: Cat[] }

const MORE = 'more'

function move<T>(list: T[], from: number, by: number): T[] {
  const to = from + by
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  next.splice(to, 0, next.splice(from, 1)[0]!)
  return next
}

/** Files the shop's categories on shelves (Necklaces, Earrings…) so the shop menu stays short and easy to browse. */
export function CategoryGroupsScreen() {
  const qc = useQueryClient()
  const toast = useToast()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [ready, setReady] = useState(false)
  const [groups, setGroups] = useState<Group[]>([])
  const [ungrouped, setUngrouped] = useState<Cat[]>([])
  const { data } = useQuery({ queryKey: ['category-groups'], queryFn: () => api<Arrangement>('/category-groups') })
  const { dirty } = useUnsaved({ g: groups.map((g) => [g.name, g.categories.map((c) => c.id)]), u: ungrouped.map((c) => c.id) }, ready)

  useEffect(() => {
    if (!data) return
    setGroups(data.groups.map((g) => ({ ...g, key: g.id })))
    setUngrouped(data.ungrouped)
    setReady(true)
  }, [data])

  const patch = (key: string, change: (g: Group) => Group) => setGroups(groups.map((g) => (g.key === key ? change(g) : g)))
  const addGroup = () => setGroups([...groups, { key: `new-${Date.now()}`, name: '', categories: [] }])
  const removeGroup = (g: Group) => { setUngrouped([...ungrouped, ...g.categories]); setGroups(groups.filter((x) => x.key !== g.key)) }

  /** Takes a category off the shelf it is on (or "More") and puts it at the end of another. */
  const relocate = (cat: Cat, to: string) => {
    const without = groups.map((g) => ({ ...g, categories: g.categories.filter((c) => c.id !== cat.id) }))
    setGroups(without.map((g) => (g.key === to ? { ...g, categories: [...g.categories, cat] } : g)))
    setUngrouped(to === MORE ? [...ungrouped.filter((c) => c.id !== cat.id), cat] : ungrouped.filter((c) => c.id !== cat.id))
  }

  const save = async () => {
    if (groups.some((g) => !g.name.trim())) { setError('Give every group a name.'); return }
    setSaving(true)
    setError('')
    try {
      await api('/category-groups', { method: 'PUT', body: JSON.stringify({ groups: groups.map((g) => ({ id: g.id, name: g.name, categoryIds: g.categories.map((c) => c.id) })) }) })
      await qc.invalidateQueries({ queryKey: ['category-groups'] })
      toast('Groups saved. The shop menu updates within a minute.')
    } catch (err) {
      setError(message(err))
    } finally {
      setSaving(false)
    }
  }

  const mover = (cat: Cat, from: string) => (
    <select className="adm-input adm-input--small" aria-label={`Move ${cat.name} to another group`} value="" onChange={(e) => e.target.value && relocate(cat, e.target.value)}>
      <option value="">Move to…</option>
      {groups.filter((g) => g.key !== from).map((g) => <option key={g.key} value={g.key}>{g.name.trim() || 'New group'}</option>)}
      {from !== MORE && <option value={MORE}>More (no group)</option>}
    </select>
  )

  return (
    <div>
      <PageHeader title="Category groups" lede="File your categories under headings like Necklaces or Earrings. On the shop menu each group shows its first few categories, with a Show more button for the rest.">
        <button type="button" className="adm-btn adm-btn--primary" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}</button>
      </PageHeader>
      {error && <p role="alert" className="adm-error">{error}</p>}

      {groups.map((g, gi) => (
        <section className="adm-card" key={g.key}>
          <div className="adm-actions" style={{ marginBottom: 10 }}>
            <input className="adm-input" style={{ flex: 1, fontWeight: 600 }} value={g.name} placeholder="Group name, e.g. Necklaces" aria-label="Group name" maxLength={40} onChange={(e) => patch(g.key, (x) => ({ ...x, name: e.target.value }))} />
            <button type="button" className="adm-btn" aria-label={`Move ${g.name || 'group'} up`} disabled={gi === 0} onClick={() => setGroups(move(groups, gi, -1))}>↑</button>
            <button type="button" className="adm-btn" aria-label={`Move ${g.name || 'group'} down`} disabled={gi === groups.length - 1} onClick={() => setGroups(move(groups, gi, 1))}>↓</button>
            <button type="button" className="adm-btn" onClick={() => removeGroup(g)}>Delete group</button>
          </div>
          {g.categories.length === 0 ? <p className="adm-help">No categories here yet. Use "Move to…" on a category below to add it.</p> : (
            <ol className="adm-ordered">
              {g.categories.map((c, ci) => (
                <li key={c.id}>
                  <span className="adm-ordered__n">{ci + 1}</span>
                  <span className="adm-ordered__text"><strong>{c.name}</strong>{c.status !== 'active' && <span className="adm-help">{c.status} (not shown)</span>}</span>
                  <span className="adm-actions">
                    <button type="button" className="adm-btn" aria-label={`Move ${c.name} up`} disabled={ci === 0} onClick={() => patch(g.key, (x) => ({ ...x, categories: move(x.categories, ci, -1) }))}>↑</button>
                    <button type="button" className="adm-btn" aria-label={`Move ${c.name} down`} disabled={ci === g.categories.length - 1} onClick={() => patch(g.key, (x) => ({ ...x, categories: move(x.categories, ci, 1) }))}>↓</button>
                    {mover(c, g.key)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}

      <p><button type="button" className="adm-btn" disabled={groups.length >= 20} onClick={addGroup}>+ Add a group</button></p>

      <section className="adm-card">
        <h2>More (no group) · {ungrouped.length}</h2>
        <p className="adm-lede">Categories that are not in any group appear together under "More" on the shop menu. New categories start here.</p>
        {ungrouped.length === 0 ? <p className="adm-help">Every category is in a group.</p> : (
          <ol className="adm-ordered">
            {ungrouped.map((c, i) => (
              <li key={c.id}>
                <span className="adm-ordered__n">{i + 1}</span>
                <span className="adm-ordered__text"><strong>{c.name}</strong>{c.status !== 'active' && <span className="adm-help">{c.status} (not shown)</span>}</span>
                <span className="adm-actions">{mover(c, MORE)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
