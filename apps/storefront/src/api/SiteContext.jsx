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

export function buildWhatsAppUrl(settings, productName, priceText) {
  const phone = (settings?.contact?.whatsapp || '').replace(/[^\d]/g, '')
  const template = settings?.commerce?.enquiryMessage || 'Hi Volta, I would like to enquire about {product} ({price}).'
  const text = template.replace('{product}', productName || '').replace('{price}', priceText || '')
  return phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`
}
