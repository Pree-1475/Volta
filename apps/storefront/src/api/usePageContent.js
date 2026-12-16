import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { getLenis } from '../lenis.js'
import { usePage } from './client.js'

/**
 * The blocks to draw for a CMS page. Besides the published page it supports two preview modes:
 *  - ?preview=<token>: a signed link that shows the saved draft.
 *  - ?cms-preview=1 inside the admin's iframe: the admin posts the blocks being edited, for a live preview.
 */
export function usePageContent(slug) {
  const [params] = useSearchParams()
  const token = params.get('preview')
  const live = params.get('cms-preview') === '1' && window.parent !== window
  const { data, loading, error } = usePage(slug, token)
  const [liveBlocks, setLiveBlocks] = useState(null)

  useEffect(() => {
    if (!live) return undefined
    const onMessage = (e) => {
      if (e.source === window.parent && e.data?.type === 'vesenti-preview' && Array.isArray(e.data.blocks)) setLiveBlocks(e.data.blocks)
    }
    window.addEventListener('message', onMessage)
    window.parent.postMessage({ type: 'vesenti-preview-ready' }, '*') // asks the admin to send the current blocks
    return () => window.removeEventListener('message', onMessage)
  }, [live])

  const blocks = liveBlocks ?? data?.blocks ?? []

  // Pinned scroll sections measure the page; re-measure once new content has mounted.
  useEffect(() => {
    if (!blocks.length) return undefined
    const t = setTimeout(() => { getLenis()?.resize(); ScrollTrigger.refresh() }, 80)
    return () => clearTimeout(t)
  }, [blocks])

  return { blocks, page: data?.page, loading: loading && !liveBlocks, notFound: !!error && !liveBlocks, preview: live || !!token }
}
