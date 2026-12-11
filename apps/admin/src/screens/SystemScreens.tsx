import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { PageHeader } from '../ui/PageHeader'
import { message } from './Resource'

export function Audience() {
  const qc = useQueryClient()
  const [error, setError] = useState('')
  const { data } = useQuery({
    queryKey: ['subscribers'],
    queryFn: () => api<{ items: Array<{ id: string; email: string; source: string; createdAt: string }> }>('/subscribers'),
  })
  const remove = async (id: string) => {
    if (!window.confirm('Remove this email from the list?')) return
    setError('')
    try {
      await api(`/subscribers/${id}`, { method: 'DELETE' })
      await qc.invalidateQueries({ queryKey: ['subscribers'] })
    } catch (err) {
      setError(message(err))
    }
  }
  return (
    <div>
      <PageHeader title="Audience" lede="People who signed up for emails through the shop. Download the list to use in your mailing tool.">
        <a href="/api/admin/subscribers/export" className="adm-btn">Export CSV</a>
      </PageHeader>
      {error && <p role="alert" className="adm-error">{error}</p>}
      <div className="adm-card">
        <table className="adm-table">
          <thead><tr><th>Email</th><th>Source</th><th>Subscribed</th><th></th></tr></thead>
          <tbody>
            {(data?.items || []).map((s) => (
              <tr key={s.id}><td>{s.email}</td><td>{s.source}</td><td>{new Date(s.createdAt).toLocaleDateString()}</td><td><button type="button" className="adm-btn adm-btn--danger" onClick={() => void remove(s.id)}>Remove</button></td></tr>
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
      <PageHeader title="Audit log" lede="A record of who changed what, and when." />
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
