import { createContext, useContext, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { apiFetch, useApi, useProducts } from '../../api/client.js'
import { useSite } from '../../api/SiteContext.jsx'

const ListingContext = createContext(null)
export const useListing = () => useContext(ListingContext)

const PAGE_SIZE = 24

/**
 * State for the shop page, shared by its blocks: which category is active, which filters are ticked, the sort order
 * and the page. The catalogue is large, so the server does the filtering, sorting and paging; this only asks for one page.
 * The URL (/collections/:slug) picks the category or collection to start from; ?page=N is the page.
 */
export function ListingProvider({ slug, children }) {
  const { site } = useSite()
  const categories = site?.categories || []
  const { data: filterData } = useApi('filters', () => apiFetch('/filters'))
  const { data: collectionData } = useApi('collections', () => apiFetch('/collections'))
  const collections = collectionData?.items || []
  const routeCollection = collections.find((c) => c.slug === slug) || null

  // What the URL starts from, until the shopper changes something.
  const urlCategory = categories.some((c) => c.slug === slug) ? slug : null
  const urlCollection = !urlCategory && routeCollection ? routeCollection.slug : null
  const base = useMemo(() => ({ activeCategory: urlCategory ?? 'all', selected: urlCollection ? { collection: [urlCollection] } : {}, sortBy: 'featured' }), [urlCategory, urlCollection])
  const [edit, setEdit] = useState({ slug, value: null })
  const state = edit.slug === slug && edit.value ? edit.value : base
  const { activeCategory, selected, sortBy } = state

  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)
  const setPage = (n) => {
    const next = new URLSearchParams(searchParams)
    if (n > 1) next.set('page', String(n)); else next.delete('page')
    setSearchParams(next)
  }
  // Any change to the filters starts again from page 1.
  const update = (change) => {
    setEdit({ slug, value: change(state) })
    if (searchParams.has('page')) setPage(1)
  }
  const setActiveCategory = (c) => update((s) => ({ ...s, activeCategory: c }))
  const setSortBy = (sort) => update((s) => ({ ...s, sortBy: sort }))
  const toggle = (group, value) => update((s) => {
    const current = s.selected[group] || []
    return { ...s, selected: { ...s.selected, [group]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] } }
  })
  const clearAll = () => update((s) => ({ ...s, activeCategory: 'all', selected: {} }))

  // The category pills win over the sidebar's category ticks, as they always have.
  const categoryList = activeCategory !== 'all' ? [activeCategory] : selected.category || []
  const attributes = Object.fromEntries(Object.entries(selected).filter(([key, values]) => key !== 'category' && key !== 'collection' && values.length))
  const query = {
    category: categoryList.join(','),
    collection: (selected.collection || []).join(','),
    filters: Object.keys(attributes).length ? JSON.stringify(attributes) : '',
    sort: sortBy === 'featured' ? '' : sortBy,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  }
  // Wait for the category/collection lists before the first request, so a collection page does not briefly load everything.
  const ready = !slug || (categories.length > 0 && !!collectionData)
  const { data: productData, loading } = useProducts(ready ? query : null)
  const products = productData?.items || []
  const total = productData?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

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
    categories, groups, loading: loading || !ready, products, activeCategory, setActiveCategory,
    selected, toggle, clearAll, sortBy, setSortBy, title,
    page, setPage, total, totalPages,
    description: routeCollection?.description || '',
    hasFilters: activeCategory !== 'all' || Object.values(selected).some((v) => v.length),
  }
  return <ListingContext.Provider value={value}>{children}</ListingContext.Provider>
}
