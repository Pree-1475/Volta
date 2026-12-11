import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'
import { message } from './Resource'

interface UserRow { id: string; username: string; name: string; role: 'owner' | 'editor'; active: boolean }
interface Form { id?: string; username: string; name: string; role: 'owner' | 'editor'; active: boolean; password: string }

const blank: Form = { username: '', name: '', role: 'editor', active: true, password: '' }

export function Users({ currentUsername }: { currentUsername: string }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [form, setForm] = useState<Form | null>(null)
  const [error, setError] = useState('')
  const { data } = useQuery({ queryKey: ['users'], queryFn: () => api<{ items: UserRow[] }>('/users') })

  const save = async () => {
    if (!form) return
    setError('')
    try {
      if (form.id) await api(`/users/${form.id}`, { method: 'PUT', body: JSON.stringify({ name: form.name, role: form.role, active: form.active, ...(form.password ? { password: form.password } : {}) }) })
      else await api('/users', { method: 'POST', body: JSON.stringify({ username: form.username, name: form.name, role: form.role, password: form.password }) })
      await qc.invalidateQueries({ queryKey: ['users'] })
      toast(form.id ? 'Changes saved' : 'Team member added')
      setForm(null)
    } catch (err) {
      setError(message(err))
    }
  }

  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f))

  if (form) {
    const isNew = !form.id
    return (
      <div>
        <PageHeader title={isNew ? 'Add a team member' : `Edit ${form.username}`} lede="Editors can change content. Owners can also manage the team." back={{ label: 'Users', onClick: () => { setForm(null); setError('') } }}>
          <button type="button" className="adm-btn" onClick={() => { setForm(null); setError('') }}>Cancel</button>
          <button type="button" className="adm-btn adm-btn--primary" onClick={save}>Save</button>
        </PageHeader>
        {error && <p role="alert" className="adm-error">{error}</p>}
        <div className="adm-card" style={{ maxWidth: 520 }}>
          {isNew && (
            <div className="adm-field">
              <label htmlFor="u-username">Sign-in ID</label>
              <input id="u-username" className="adm-input" autoCapitalize="none" value={form.username} onChange={(e) => set({ username: e.target.value })} />
              <span className="adm-help">Lowercase letters, numbers, . - _ (at least 3 characters).</span>
            </div>
          )}
          <div className="adm-field">
            <label htmlFor="u-name">Name</label>
            <input id="u-name" className="adm-input" value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div className="adm-field">
            <label htmlFor="u-role">Role</label>
            <select id="u-role" className="adm-select" value={form.role} onChange={(e) => set({ role: e.target.value as Form['role'] })}>
              <option value="editor">Editor</option>
              <option value="owner">Owner</option>
            </select>
          </div>
          {!isNew && (
            <label style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <input type="checkbox" checked={form.active} onChange={(e) => set({ active: e.target.checked })} /> Can sign in
            </label>
          )}
          <div className="adm-field">
            <label htmlFor="u-password">{isNew ? 'Password' : 'New password (leave empty to keep it)'}</label>
            <input id="u-password" type="password" autoComplete="new-password" className="adm-input" value={form.password} onChange={(e) => set({ password: e.target.value })} />
            <span className="adm-help">At least 10 characters.</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Users" lede="People who can sign in to this admin.">
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setForm(blank)}>+ Add team member</button>
      </PageHeader>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Name</th><th>Sign-in ID</th><th>Role</th><th>Can sign in</th><th></th></tr></thead>
          <tbody>
            {(data?.items ?? []).map((u) => (
              <tr key={u.id}>
                <td>{u.name}{u.username === currentUsername && <span className="adm-help"> (you)</span>}</td>
                <td>{u.username}</td><td>{u.role}</td><td>{u.active ? 'Yes' : 'No'}</td>
                <td><button type="button" className="adm-btn" onClick={() => setForm({ ...u, password: '' })}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
