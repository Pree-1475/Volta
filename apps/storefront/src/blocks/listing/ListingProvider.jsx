import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { apiFetch, useApi, useProducts } from '../../api/client.js'
import { useSite } from '../../api/SiteContext.jsx'

const ListingContext = createContext(null)
export const useListing = () => useContext(ListingContext)

/** Product ids of one collection, fetched on demand (collections can be hand-picked or rule-based). */
function useCollectionIds(slugs) {
  const [ids, setIds] = useState({})
  const key = slugs.join('|')
  useEffect(() => {
    let cancelled = false
    slugs.forEach((slug) => {
      apiFetch(`/products?collection=${encodeURIComponent(slug)}&limit=200`)
        .then((d) => { if (!cancelled) setIds((prev) => ({ ...prev, [slug]: new Set(d.items.map((p) => p.id)) })) })
        .catch(() => {})
    })
    return () => { cancelled = true }
  }, [key])
  return ids
}

/**
 * State for the shop page, shared by its blocks: which category is active, which filters are ticked,
 * and the resulting product list. The URL (/collections/:slug) picks a category or a collection to start from.
 */
export function ListingProvider({ slug, children }) {
  const { site } = useSite()
  const categories = site?.categories || []
  const { data: productData, loading } = useProducts({ limit: 200 })
  const { data: filterData } = useApi('filters', () => apiFetch('/filters'))
  const { data: collectionData } = useApi('collections', () => apiFetch('/collections'))
  const products = productData?.items || []
  const collections = collectionData?.items || []

  const routeCollection = collections.find((c) => c.slug === slug) || null
  const [activeCategory, setActiveCategory] = useState('all')
  const [selected, setSelected] = useState({})
  const [sortBy, setSortBy] = useState('featured')

  // Re-apply the starting point whenever the URL changes.
  useEffect(() => {
    const isCategory = categories.some((c) => c.slug === slug)
    setActiveCategory(isCategory ? slug : 'all')
    setSelected(!isCategory && routeCollection ? { collection: [routeCollection.slug] } : {})
  }, [slug, categories.length, routeCollection?.slug])

  const collectionIds = useCollectionIds(selected.collection || [])

  const toggle = (group, value) => setSelected((prev) => {
    const current = prev[group] || []
    return { ...prev, [group]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] }
  })
  const clearAll = () => { setActiveCategory('all'); setSelected({}) }

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      if (activeCategory !== 'all' && p.category?.slug !== activeCategory) return false
      return Object.entries(selected).every(([key, values]) => {
        if (!values.length) return true
        if (key === 'category') return values.includes(p.category?.slug)
        if (key === 'collection') return values.some((s) => collectionIds[s]?.has(p.id))
        return (p.attributes?.[key] || []).some((v) => values.includes(v))
      })
    })
    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    return list
  }, [products, activeCategory, selected, sortBy, collectionIds])

  const activeCat = categories.find((c) => c.slug === activeCategory)
  const title = activeCat?.name || routeCollection?.title || `${site?.settings?.brand?.name || ''} Collection`.trim()
  // The API lists option names; category and collection filters work on slugs.
  const groups = useMemo(() => (filterData?.groups || []).map((g) => ({
    ...g,
    options: g.options.map((label) => {
      const match = g.key === 'category' ? categories.find((c) => c.name === label) : g.key === 'collection' ? collections.find((c) => c.title === label) : null
      return { label, value: match?.slug ?? label }
    }),
  })), [filterData, categories, collections])

  const value = {
    categories, groups, loading, filtered, activeCategory, setActiveCategory,
    selected, toggle, clearAll, sortBy, setSortBy, title,
    description: routeCollection?.description || '',
    hasFilters: activeCategory !== 'all' || Object.values(selected).some((v) => v.length),
  }
  return <ListingContext.Provider value={value}>{children}</ListingContext.Provider>
}
