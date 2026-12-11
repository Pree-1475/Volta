import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useProducts } from '../api/client'
import { useLabel } from '../api/SiteContext.jsx'
import ProductCard from '../components/ui/ProductCard'
import { toCard } from '../lib/toCard'

export function Search() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const { data, loading } = useProducts({ q, limit: 48 })
  const noResults = useLabel('noSearchResults')
  const items = data?.items || []

  useEffect(() => { document.title = q ? `Search: ${q}` : 'Search' }, [q])

  return (
    <main id="main" tabIndex={-1} className="cms-section outline-none" style={{ minHeight: '60vh' }}>
      <div className="cms-container">
        <h1 className="cms-heading">{q ? `Results for “${q}”` : 'All pieces'}</h1>
        {loading ? (
          <p aria-busy="true">Searching…</p>
        ) : items.length === 0 ? (
          <p>{noResults}</p>
        ) : (
          <ul className="col-grid">{items.map((p) => <ProductCard key={p.id} product={toCard(p)} />)}</ul>
        )}
      </div>
    </main>
  )
}
