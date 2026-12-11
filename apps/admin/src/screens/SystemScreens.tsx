import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'

export function Reviews() {
  const qc = useQueryClient()
  const { data } = useQuery({
    queryKey: ['reviews'],
    queryFn: () => api<{ items: Array<{ id: string; author: string; rating: number; body: string; status: string }> }>('/reviews'),
  })
  const setStatus = async (id: string, action: 'approve' | 'reject') => {
    await api(`/reviews/${id}/${action}`, { method: 'POST' })
    await qc.invalidateQueries({ queryKey: ['reviews'] })
  }
  return (
    <div>
      <div className="adm-head"><h1>Reviews</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Author</th><th>Rating</th><th>Review</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {(data?.items || []).map((r) => (
              <tr key={r.id}>
                <td>{r.author}</td>
                <td>{'★'.repeat(r.rating)}</td>
                <td>{r.body}</td>
                <td><span className="adm-badge">{r.status}</span></td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="adm-btn" onClick={() => setStatus(r.id, 'approve')}>Approve</button>
                  <button type="button" className="adm-btn adm-btn--danger" onClick={() => setStatus(r.id, 'reject')}>Reject</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Redirects() {
  const qc = useQueryClient()
  const [fromPath, setFromPath] = useState('')
  const [toPath, setToPath] = useState('')
  const { data } = useQuery({
    queryKey: ['redirects'],
    queryFn: () => api<{ items: Array<{ id: string; fromPath: string; toPath: string; statusCode: number }> }>('/redirects'),
  })
  const add = async (e: FormEvent) => {
    e.preventDefault()
    await api('/redirects', { method: 'POST', body: JSON.stringify({ fromPath, toPath, statusCode: 301 }) })
    setFromPath('')
    setToPath('')
    await qc.invalidateQueries({ queryKey: ['redirects'] })
  }
  return (
    <div>
      <div className="adm-head"><h1>Redirects</h1></div>
      <form onSubmit={add} className="adm-card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input className="adm-input" style={{ maxWidth: 220 }} placeholder="/old-path" value={fromPath} onChange={(e) => setFromPath(e.target.value)} required />
        <input className="adm-input" style={{ maxWidth: 220 }} placeholder="/new-path" value={toPath} onChange={(e) => setToPath(e.target.value)} required />
        <button type="submit" className="adm-btn adm-btn--primary">Add Redirect</button>
      </form>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>From</th><th>To</th><th>Code</th></tr></thead>
          <tbody>
            {(data?.items || []).map((r) => (
              <tr key={r.id}><td>{r.fromPath}</td><td>{r.toPath}</td><td>{r.statusCode}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Audience() {
  const { data } = useQuery({
    queryKey: ['subscribers'],
    queryFn: () => api<{ items: Array<{ id: string; email: string; source: string; createdAt: string }> }>('/subscribers'),
  })
  return (
    <div>
      <div className="adm-head">
        <h1>Audience</h1>
        <a href="/api/admin/subscribers/export" className="adm-btn">Export CSV</a>
      </div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Email</th><th>Source</th><th>Subscribed</th></tr></thead>
          <tbody>
            {(data?.items || []).map((s) => (
              <tr key={s.id}><td>{s.email}</td><td>{s.source}</td><td>{new Date(s.createdAt).toLocaleDateString()}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Users() {
  const { data } = useQuery({
    queryKey: ['users'],
    queryFn: () => api<{ items: Array<{ id: string; username: string; name: string; role: string; active: boolean }> }>('/users'),
  })
  return (
    <div>
      <div className="adm-head"><h1>Users</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Name</th><th>Sign-in ID</th><th>Role</th><th>Active</th></tr></thead>
          <tbody>
            {(data?.items || []).map((u) => (
              <tr key={u.id}><td>{u.name}</td><td>{u.username}</td><td>{u.role}</td><td>{u.active ? 'Yes' : 'No'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function AuditLog() {
  const { data } = useQuery({
    queryKey: ['audit'],
    queryFn: () => api<{ items: Array<{ id: string; username: string; action: string; entity: string; summary: string; createdAt: string }> }>('/audit'),
  })
  return (
    <div>
      <div className="adm-head"><h1>Audit Log</h1></div>
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>When</th><th>User</th><th>Action</th><th>Entity</th><th>Summary</th></tr></thead>
          <tbody>
            {(data?.items || []).map((a) => (
              <tr key={a.id}>
                <td>{new Date(a.createdAt).toLocaleString()}</td>
                <td>{a.username || '—'}</td>
                <td>{a.action}</td>
                <td>{a.entity}</td>
                <td>{a.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Account({ user, onLogout }: { user: { username: string; name: string; role: string }; onLogout: () => void }) {
  return (
    <div>
      <div className="adm-head"><h1>Account</h1></div>
      <div className="adm-card">
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Sign-in ID:</strong> {user.username}</p>
        <p><strong>Role:</strong> {user.role}</p>
        <button type="button" className="adm-btn adm-btn--danger" onClick={onLogout}>Sign Out</button>
      </div>
    </div>
  )
}
