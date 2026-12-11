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

/** A piece of shop wording the owner can change (Admin → Site & Globals → Text & labels). Empty until the site has loaded. */
export function useLabel(key) {
  return useContext(SiteContext).site?.settings?.labels?.[key] ?? ''
}
