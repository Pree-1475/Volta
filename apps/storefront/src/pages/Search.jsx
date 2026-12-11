import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useProducts } from '../api/client'
import ProductCard from '../components/ui/ProductCard'

export function Search() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const { data, loading } = useProducts({ q, limit: 48 })
  const items = data?.items || []

  useEffect(() => {
    document.title = q ? `Search: ${q} — Volta` : 'Search — Volta'
  }, [q])

  return (
    <section className="cms-section" style={{ minHeight: '60vh' }}>
      <div className="cms-container">
        <p className="cms-eyebrow">Search</p>
        <h1 className="cms-heading">{q ? `Results for “${q}”` : 'All Pieces'}</h1>
        {loading ? (
          <p>Searching...</p>
        ) : items.length === 0 ? (
          <p>No pieces matched your search.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 24 }}>
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
