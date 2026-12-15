import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/Toast'
import { message } from './Resource'

interface Review { id: string; author: string; city: string; rating: number; body: string; status: 'pending' | 'approved' | 'rejected'; featured: boolean; source: string; productId: string | null; createdAt: string }

const LABEL = { pending: 'Waiting', approved: 'Shown', rejected: 'Hidden' } as const

/** Customer reviews are moderated, never written here: show, hide, feature or delete. */
export function Reviews() {
  const qc = useQueryClient()
  const toast = useToast()
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | Review['status']>('all')
  const { data } = useQuery({ queryKey: ['reviews'], queryFn: () => api<{ items: Review[] }>('/reviews') })
  const all = data?.items ?? []
  const productIds = [...new Set(all.map((r) => r.productId).filter((id): id is string => !!id))].slice(0, 200)
  const { data: products } = useQuery({ queryKey: ['review-products', productIds.join()], enabled: productIds.length > 0, queryFn: () => api<{ items: Array<{ id: string; name: string }> }>(`/products?ids=${productIds.join(',')}&limit=200`) })
  const nameOf = (id: string | null) => products?.items.find((p) => p.id === id)?.name
  const shown = filter === 'all' ? all : all.filter((r) => r.status === filter)

  const act = async (action: () => Promise<unknown>, done: string) => {
    setError('')
    try {
      await action()
      await qc.invalidateQueries({ queryKey: ['reviews'] })
      toast(done)
    } catch (err) {
      setError(message(err))
    }
  }
  const remove = (r: Review) => window.confirm(`Delete ${r.author}'s review for good? To keep it but stop showing it, use Hide.`) && act(() => api(`/reviews/${r.id}`, { method: 'DELETE' }), 'Review deleted')

  return (
    <div>
      <PageHeader title="Reviews" lede="What customers have said. You decide what the shop shows, but you can't write or edit a review, so every one stays genuine." />
      {error && <p role="alert" className="adm-error">{error}</p>}
      {all.length > 0 && (
        <div className="adm-tabs" role="tablist" aria-label="Filter reviews">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? `All (${all.length})` : `${LABEL[f]} (${all.filter((r) => r.status === f).length})`}</button>
          ))}
        </div>
      )}
      <div className="adm-card">
        {all.length === 0 ? (
          <div>
            <h2>No reviews yet</h2>
            <p className="adm-lede">Reviews appear here when customers submit them, and wait for you to show or hide them. The shop doesn't have a review form yet, so nothing is shown to shoppers until that exists.</p>
          </div>
        ) : shown.length === 0 ? (
          <p className="adm-help">Nothing in this view.</p>
        ) : shown.map((r) => (
          <article key={r.id} className={`adm-review${r.status === 'rejected' ? ' adm-review--hidden' : ''}`}>
            <div>
              <div className="adm-review__meta">
                <span className="adm-review__stars" aria-label={`${r.rating} out of 5`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>{' '}
                <strong style={{ color: 'var(--color-ink)' }}>{r.author}</strong>{r.city && `, ${r.city}`} · {new Date(r.createdAt).toLocaleDateString()}
                {nameOf(r.productId) && <> · on {nameOf(r.productId)}</>}
              </div>
              <blockquote>{r.body}</blockquote>
              <div style={{ marginTop: 6 }}>
                <span className={`adm-badge ${r.status === 'approved' ? 'adm-badge--active' : r.status === 'pending' ? 'adm-badge--draft' : ''}`}>{LABEL[r.status]}</span>
                {r.featured && <span className="adm-badge" style={{ marginLeft: 6 }}>Featured on home page</span>}
              </div>
            </div>
            <div className="adm-actions" style={{ alignSelf: 'start' }}>
              {r.status === 'approved'
                ? <button type="button" className="adm-btn" onClick={() => act(() => api(`/reviews/${r.id}/reject`, { method: 'POST' }), 'Review hidden')}>Hide</button>
                : <button type="button" className="adm-btn adm-btn--primary" onClick={() => act(() => api(`/reviews/${r.id}/approve`, { method: 'POST' }), 'Review shown')}>Show</button>}
              <button type="button" className="adm-btn" onClick={() => act(() => api(`/reviews/${r.id}`, { method: 'PATCH', body: JSON.stringify({ featured: !r.featured }) }), r.featured ? 'Removed from home page' : 'Featured on home page')}>{r.featured ? 'Unfeature' : 'Feature'}</button>
              <button type="button" className="adm-btn adm-btn--danger" onClick={() => remove(r)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
