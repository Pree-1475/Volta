import { useEffect, useState } from 'react'

const cache = new Map()

export async function apiFetch(path, options = {}) {
  const res = await fetch(`/api/public${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const message = err?.error?.message || `Request failed (${res.status})`
    const error = new Error(message)
    error.status = res.status
    throw error
  }
  return res.json()
}

export function useApi(key, fetcher) {
  const [state, setState] = useState(() => ({
    data: key && cache.has(key) ? cache.get(key) : null,
    loading: key ? !cache.has(key) : false,
    error: null,
  }))

  useEffect(() => {
    if (!key) return
    if (cache.has(key)) {
      setState({ data: cache.get(key), loading: false, error: null })
      return
    }
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: null }))
    fetcher()
      .then((data) => {
        cache.set(key, data)
        if (!cancelled) setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (!cancelled) setState({ data: null, loading: false, error })
      })
    return () => {
      cancelled = true
    }
  }, [key])

  return state
}

export function usePage(slug, previewToken) {
  const qs = previewToken ? `?preview=${encodeURIComponent(previewToken)}` : ''
  const key = previewToken ? null : `page:${slug}`
  const [previewState, setPreviewState] = useState({ data: null, loading: !!previewToken, error: null })

  useEffect(() => {
    if (!previewToken) return
    let cancelled = false
    setPreviewState({ data: null, loading: true, error: null })
    apiFetch(`/pages/${encodeURIComponent(slug)}${qs}`)
      .then((data) => {
        if (!cancelled) setPreviewState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (!cancelled) setPreviewState({ data: null, loading: false, error })
      })
    return () => {
      cancelled = true
    }
  }, [slug, previewToken])

  const cached = useApi(key, () => apiFetch(`/pages/${encodeURIComponent(slug)}`))
  return previewToken ? previewState : cached
}

export function useProducts(params = {}) {
  const sp = new URLSearchParams()
  if (params.category) sp.set('category', params.category)
  if (params.collection) sp.set('collection', params.collection)
  if (params.q) sp.set('q', params.q)
  if (params.limit) sp.set('limit', String(params.limit))
  if (params.offset) sp.set('offset', String(params.offset))
  const qs = sp.toString() ? `?${sp.toString()}` : ''
  return useApi(`products:${qs}`, () => apiFetch(`/products${qs}`))
}

export function useProduct(slug) {
  return useApi(slug ? `product:${slug}` : null, () => apiFetch(`/products/${encodeURIComponent(slug)}`))
}
