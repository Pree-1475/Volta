import { createContext, useContext } from 'react'
import { apiFetch, useApi } from './client'

const SiteContext = createContext({ site: null, loading: true, error: null })

export function SiteProvider({ children }) {
  const { data, loading, error } = useApi('site', () => apiFetch('/site'))
  return <SiteContext.Provider value={{ site: data, loading, error }}>{children}</SiteContext.Provider>
}

export function useSite() {
  return useContext(SiteContext)
}
