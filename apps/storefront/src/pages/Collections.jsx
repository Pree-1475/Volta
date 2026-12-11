import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductCard from '../components/ui/ProductCard.jsx'
import { apiFetch, useApi, usePage, useProducts } from '../api/client.js'
import { useSite } from '../api/SiteContext.jsx'
import '../components/ui/ui.css'
import './Collections.css'

const emptyFilters = { material: [], colour: [], category: [], style: [], collection: [] }

export default function Collections() {
  const { slug } = useParams()
  const { site } = useSite()
  const { data: pageData } = usePage('collections')
  const { data: prodData, loading } = useProducts({ limit: 200 })
  const { data: filterData } = useApi('filters', () => apiFetch('/filters'))

  const [activePill, setActivePill] = useState('all')
  const [filters, setFilters] = useState(emptyFilters)
  const [sortBy, setSortBy] = useState('featured')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const categories = site?.categories || []
  const products = prodData?.items || []
  const sidebarGroups = filterData?.groups || []

  const heroBlock = pageData?.blocks?.find((b) => b.type === 'listing_hero')?.props || {}
  const storyBlock = pageData?.blocks?.find((b) => b.type === 'collection_story')?.props || {}

  useEffect(() => {
    if (!slug) {
      setActivePill('all')
      setFilters(emptyFilters)
      return
    }
    if (categories.some((c) => c.slug === slug)) {
      setActivePill(slug)
      setFilters(emptyFilters)
    } else if (slug === 'best-sellers') {
      setActivePill('all')
      setFilters({ ...emptyFilters, collection: ['Best Sellers'] })
    } else if (slug === 'new-arrivals') {
      setActivePill('all')
      setFilters({ ...emptyFilters, collection: ['New Arrivals'] })
    } else {
      setActivePill('all')
      setFilters(emptyFilters)
    }
  }, [slug, categories])

  const activeCat = categories.find((c) => c.slug === activePill)
  useEffect(() => {
    document.title = `${activeCat ? activeCat.name : 'Collections'} — Volta`
  }, [activeCat])

  const toggleFilter = (groupKey, value) => {
    setFilters((prev) => {
      const cur = prev[groupKey] || []
      const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]
      return { ...prev, [groupKey]: next }
    })
  }

  const filtered = useMemo(() => {
    let list = products
    if (activePill !== 'all') {
      list = list.filter((p) => p.category?.slug === activePill)
    }
    if (filters.category?.length) {
      list = list.filter((p) => filters.category.includes(p.category?.name))
    }
    for (const key of ['material', 'colour', 'style']) {
      if (filters[key]?.length) {
        list = list.filter((p) => (p.attributes?.[key] || []).some((v) => filters[key].includes(v)))
      }
    }
    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price)
    else if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    return list
  }, [products, activePill, filters, sortBy])

  const heroImg = heroBlock.image?.src

  return (
    <main id="main" className="col-page">
      <section className="col-hero">
        {heroImg && <img src={heroImg} alt={heroBlock.image?.alt || 'Volta Collections'} className="col-hero__img" />}
        <div className="col-hero__overlay">
          <h1 className="col-hero__title">{heroBlock.title || 'Volta'}</h1>
          <div className="col-hero__quick">
            {(heroBlock.quickLinks || []).map((q) => (
              <Link key={q.slug} to={`/collections/${q.slug}`} className="col-hero__link">
                <span>{q.label}</span>
                <small>{q.desc}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="col-pills">
        <button type="button" className={`col-pill ${activePill === 'all' ? 'is-active' : ''}`} onClick={() => setActivePill('all')}>
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            type="button"
            className={`col-pill ${activePill === c.slug ? 'is-active' : ''}`}
            onClick={() => setActivePill(c.slug)}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="col-toolbar">
        <button type="button" className="col-filter-btn" onClick={() => setMobileFiltersOpen((o) => !o)}>
          Filters
        </button>
        <span className="col-count">{filtered.length} pieces</span>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort products" className="col-sort">
          <option value="featured">Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      <div className="col-layout">
        <aside className={`col-sidebar ${mobileFiltersOpen ? 'is-open' : ''}`}>
          {sidebarGroups.map((g) => (
            <div key={g.key} className="col-filter-group">
              <h3>{g.title}</h3>
              {g.options.map((opt) => (
                <label key={opt} className="col-filter-opt">
                  <input
                    type="checkbox"
                    checked={(filters[g.key] || []).includes(opt)}
                    onChange={() => toggleFilter(g.key, opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          ))}
        </aside>

        <div className="col-grid">
          {loading ? (
            <p>Loading pieces...</p>
          ) : filtered.length === 0 ? (
            <p>No pieces match the selected filters.</p>
          ) : (
            filtered.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  id: p.id,
                  name: p.name,
                  href: p.href,
                  image: p.image,
                  images: p.images,
                  price: p.price,
                  compareAtPrice: p.compareAt,
                  badge: p.badge,
                }}
              />
            ))
          )}
        </div>
      </div>

      <section className="col-story">
        <h2>{activeCat ? `${activeCat.name} ${storyBlock.headingSuffix || 'by Volta'}` : 'Volta Collections'}</h2>
        <p>{storyBlock.fallbackBody || 'Every Volta piece is crafted in small batches.'}</p>
      </section>
    </main>
  )
}
