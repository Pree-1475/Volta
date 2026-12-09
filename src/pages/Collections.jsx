import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductCard from '../components/ui/ProductCard.jsx'
import {
  collectionCatalog,
  EDITORIAL_TILES,
  HERO_QUICK_LINKS,
  PILL_CATEGORIES,
  SIDEBAR_GROUPS,
} from '../data/collections.js'
import '../components/ui/ui.css'
import './Collections.css'

const CATEGORY_TITLES = {
  all: 'All Jewelry & Silver Idols',
  rings: 'Rings',
  necklaces: 'Necklaces',
  earrings: 'Earrings',
  bracelets: 'Bracelets',
  'silver-god-idols': 'Pure Silver God Idols',
  'best-sellers': 'Best Sellers',
  'new-arrivals': 'New Arrivals',
}

const emptyFilters = { material: [], colour: [], category: [], style: [], collection: [] }

export default function Collections() {
  const { slug } = useParams()
  const [activePill, setActivePill] = useState('all')
  const [filters, setFilters] = useState(emptyFilters)
  const [sortBy, setSortBy] = useState('featured')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [wishlist, setWishlist] = useState(() => new Set())

  useEffect(() => {
    if (!slug) {
      setActivePill('all')
      setFilters(emptyFilters)
      return
    }
    if (PILL_CATEGORIES.some((p) => p.id === slug)) {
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
  }, [slug])

  useEffect(() => {
    const label = CATEGORY_TITLES[activePill] || 'Collections'
    document.title = `${label} — Volta`
  }, [activePill])

  const toggleFilter = (group, value) => {
    setFilters((prev) => {
      const has = prev[group].includes(value)
      return {
        ...prev,
        [group]: has ? prev[group].filter((v) => v !== value) : [...prev[group], value],
      }
    })
  }

  const clearAll = () => {
    setActivePill('all')
    setFilters(emptyFilters)
  }

  const hasSidebarFilters = Object.values(filters).some((arr) => arr.length > 0)

  const visibleProducts = useMemo(() => {
    let list = collectionCatalog.filter((item) => {
      if (activePill !== 'all' && item.category !== activePill) return false
      if (filters.category.length && !filters.category.includes(item.category)) return false
      if (filters.material.length && !filters.material.some((m) => item.material.includes(m))) return false
      if (filters.colour.length && !filters.colour.includes(item.colour)) return false
      if (filters.style.length && !filters.style.includes(item.style)) return false
      if (filters.collection.length && !filters.collection.includes(item.collection)) return false
      return true
    })

    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price)
    else if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    else if (sortBy === 'rating') list = [...list].sort((a, b) => b.rating - a.rating)

    return list
  }, [activePill, filters, sortBy])

  const toggleWishlist = (id) => {
    setWishlist((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Interleave 2x2 editorial feature tiles at fixed grid positions when enough items are visible
  const gridEntries = useMemo(() => {
    const entries = []
    visibleProducts.forEach((product, idx) => {
      entries.push({ type: 'product', key: product.id, product })
      const tile = EDITORIAL_TILES.find((t) => t.afterIndex === idx + 1)
      if (tile && visibleProducts.length >= idx + 3) {
        entries.push({ type: 'feature', key: tile.id, tile })
      }
    })
    return entries
  }, [visibleProducts])

  const headingLabel = CATEGORY_TITLES[activePill] || 'Volta Collection'

  return (
    <main id="main" tabIndex={-1} className="col-page outline-none">
      {/* 1. Editorial Hero Banner */}
      <section className="col-hero" aria-label="Collections">
        <img
          src="/photos/showcase/switcher-women.jpg"
          alt="Woman wearing Volta 18K gold-plated jewelry"
          className="col-hero__img"
          decoding="async"
        />
        <div className="col-hero__scrim" aria-hidden="true" />
        <div className="col-hero__inner">
          <h1 className="col-hero__title">volta</h1>
          <div className="col-hero__links" role="navigation" aria-label="Quick categories">
            {HERO_QUICK_LINKS.map((q) => (
              <button
                key={q.slug}
                type="button"
                className={`col-hero__link${activePill === q.slug ? ' is-active' : ''}`}
                onClick={() => setActivePill(q.slug)}
              >
                <span className="col-hero__link-name">{q.label}</span>
                <span className="col-hero__link-desc">{q.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Sidebar + Filter Bar + 4-Column Product Grid */}
      <div className="col-body">
        <aside className={`col-sidebar${mobileFiltersOpen ? ' is-open' : ''}`} aria-label="Filter products">
          {hasSidebarFilters && (
            <div className="col-sidebar__head">
              <span className="text-xs font-medium">{visibleProducts.length} pieces</span>
              <button type="button" className="col-sidebar__clear" onClick={clearAll}>Clear all</button>
            </div>
          )}
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.key} className="col-group">
              <h2 className="col-group__title">{group.title}</h2>
              <ul className="col-group__list">
                {group.options.map((opt) => {
                  const value = typeof opt === 'string' ? opt : opt.value
                  const label = typeof opt === 'string' ? opt : opt.label
                  const checked = filters[group.key].includes(value)
                  return (
                    <li key={value}>
                      <label className="col-check">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFilter(group.key, value)}
                        />
                        <span>{label}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </aside>

        <section aria-label="Product catalog">
          <div className="col-topbar">
            <div className="col-pills" role="tablist" aria-label="Category filter">
              {PILL_CATEGORIES.map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={activePill === pill.id}
                  className={`col-pill${activePill === pill.id ? ' is-active' : ''}`}
                  onClick={() => setActivePill(pill.id)}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="col-actions">
              <button
                type="button"
                className="col-filter-toggle"
                aria-expanded={mobileFiltersOpen}
                onClick={() => setMobileFiltersOpen((o) => !o)}
              >
                {mobileFiltersOpen ? 'Hide Filters' : 'Filters'}
              </button>
              <label className="col-sort">
                <span className="sr-only">Sort products</span>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort products">
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </label>
            </div>
          </div>

          {gridEntries.length === 0 ? (
            <div className="col-empty">
              <p>No pieces match your selected filters.</p>
              <button type="button" className="col-pill mt-4" onClick={clearAll}>Reset filters</button>
            </div>
          ) : (
            <ul className="col-grid">
              {gridEntries.map((entry) =>
                entry.type === 'product' ? (
                  <ProductCard
                    key={entry.key}
                    product={entry.product}
                    isWishlisted={wishlist.has(entry.product.id)}
                    onToggleWishlist={() => toggleWishlist(entry.product.id)}
                    onAddToBag={() => {}}
                  />
                ) : (
                  <li key={entry.key} className="col-feature">
                    <img src={entry.tile.image} alt={entry.tile.alt} className="col-feature__img" loading="lazy" />
                    <div className="col-feature__scrim" aria-hidden="true" />
                    <div className="col-feature__content">
                      <h3 className="col-feature__title">
                        {entry.tile.title} <em>{entry.tile.italic}</em>
                      </h3>
                      <p className="col-feature__body">{entry.tile.body}</p>
                    </div>
                    <Link to={entry.tile.href} className="col-feature__link" aria-label={`${entry.tile.title} ${entry.tile.italic}`} />
                  </li>
                )
              )}
            </ul>
          )}
        </section>
      </div>

      {/* 3. Editorial SEO / Brand Story Block */}
      <section className="col-seo" aria-label="About this collection">
        <h2 className="col-seo__heading">{headingLabel} — Handcrafted Elegance in 18K Gold &amp; Pure Silver</h2>
        <p className="col-seo__text">
          Discover Volta’s women-first collection of 18K gold-plated rings, layered necklaces, everyday hoops, and delicate bracelets alongside BIS hallmarked 999 and 925 pure silver god idols. Each piece is finished with a skin-friendly, anti-tarnish coat built to keep its warmth and lustre through daily wear.
        </p>
        <p className="col-seo__text">
          Whether you are styling effortless minimal layers for work, choosing a statement piece for festive evenings, or selecting a sacred silver idol for your home altar, every Volta design is crafted in India with care and delivered free across the country.
        </p>
      </section>
    </main>
  )
}
