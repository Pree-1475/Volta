import { useEffect } from 'react'
import { useSite } from '../api/SiteContext'

/** Sets the browser tab title from a CMS page's SEO title (the server already did this for first loads and crawlers). */
export function usePageMeta(page) {
  const { site } = useSite()
  useEffect(() => {
    if (!page) return
    const suffix = site?.settings?.seo?.titleSuffix || ''
    document.title = page.seo?.title || (page.slug === 'home' ? site?.settings?.brand?.name : `${page.title} ${suffix}`.trim()) || document.title
  }, [page, site])
}
