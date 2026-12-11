import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

interface DashboardData {
  counts: {
    drafts: number
    productsWithoutPhotos: number
    lowStock: number
    pendingReviews: number
    unpublishedPageChanges: number
  }
  recentAudit: Array<{ id: string; userEmail: string; action: string; entity: string; summary: string; createdAt: string }>
}

export function Dashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<DashboardData>('/dashboard'),
  })

  if (isLoading) return <p>Loading dashboard...</p>
  if (error || !data) return <p>Unable to load dashboard.</p>

  const stats = [
    { label: 'Drafts', value: data.counts.drafts },
    { label: 'Unpublished Page Changes', value: data.counts.unpublishedPageChanges },
    { label: 'Products Without Photos', value: data.counts.productsWithoutPhotos },
    { label: 'Low Stock Variants', value: data.counts.lowStock },
    { label: 'Pending Reviews', value: data.counts.pendingReviews },
  ]

  return (
    <div>
      <div className="adm-head">
        <h1>Dashboard</h1>
      </div>
      <div className="adm-grid">
        {stats.map((s) => (
          <div key={s.label} className="adm-stat">
            <div className="adm-stat__num">{s.value}</div>
            <div className="adm-stat__label">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="adm-card">
        <h2>Recent Activity</h2>
        {data.recentAudit.length === 0 ? (
          <p className="adm-help">No recent activity.</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>When</th>
                <th>User</th>
                <th>Action</th>
                <th>Summary</th>
              </tr>
            </thead>
            <tbody>
              {data.recentAudit.map((a) => (
                <tr key={a.id}>
                  <td>{new Date(a.createdAt).toLocaleString()}</td>
                  <td>{a.userEmail || '—'}</td>
                  <td><span className="adm-badge">{a.action}</span></td>
                  <td>{a.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
