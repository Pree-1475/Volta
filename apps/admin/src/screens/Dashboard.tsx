import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { PageHeader } from '../ui/PageHeader'

interface DashboardData {
  checklist: Array<{ id: string; label: string; done: boolean; to: string }>
  counts: {
    drafts: number
    productsWithoutPhotos: number
    lowStock: number
    pendingReviews: number
    pendingVerificationOrders?: number
    unpublishedPageChanges: number
  }
  recentAudit: Array<{ id: string; username: string; action: string; entity: string; summary: string; createdAt: string }>
}

export function Dashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<DashboardData>('/dashboard'),
  })

  if (isLoading) return <p>Loading dashboard...</p>
  if (error || !data) return <p>Unable to load dashboard.</p>

  const c = data.counts
  const stats = [
    { label: 'Orders awaiting verification', value: c.pendingVerificationOrders ?? 0, to: '/orders', alert: (c.pendingVerificationOrders ?? 0) > 0 },
    { label: 'Pages with unpublished changes', value: c.unpublishedPageChanges, to: '/pages', alert: c.unpublishedPageChanges > 0 },
    { label: 'Products without photos', value: c.productsWithoutPhotos, to: '/products', alert: c.productsWithoutPhotos > 0 },
    { label: 'Low-stock options', value: c.lowStock, to: '/products', alert: c.lowStock > 0 },
    { label: 'Reviews waiting', value: c.pendingReviews, to: '/reviews', alert: c.pendingReviews > 0 },
    { label: 'Draft items', value: c.drafts, to: '/products', alert: false },
  ]

  return (
    <div>
      <PageHeader title="Dashboard" lede="What needs your attention, and shortcuts to the things you do most.">
        <Link to="/products" className="adm-btn adm-btn--primary">+ Add a product</Link>
        <Link to="/media" className="adm-btn">Upload photos</Link>
        <Link to="/pages" className="adm-btn">Edit a page</Link>
      </PageHeader>
      {data.checklist.some((c) => !c.done) && (
        <section className="adm-card">
          <h2>Before you launch</h2>
          <p className="adm-lede">A few things the shop still needs from you.</p>
          <ul className="adm-checklist">
            {data.checklist.map((c) => (
              <li key={c.id}>
                <span className={`adm-tick${c.done ? ' adm-tick--done' : ''}`} aria-hidden>{c.done ? '✓' : ''}</span>
                <span className={c.done ? 'adm-done' : undefined}>{c.label}</span>
                {!c.done && <Link to={c.to} className="adm-btn">Fix this</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="adm-grid">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className={`adm-stat${s.alert ? ' adm-stat--alert' : ''}`}>
            <div className="adm-stat__num">{s.value}</div>
            <div className="adm-stat__label">{s.label}</div>
          </Link>
        ))}
      </div>
      <div className="adm-card">
        <h2>Recent activity</h2>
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
                  <td>{a.username || '—'}</td>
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
