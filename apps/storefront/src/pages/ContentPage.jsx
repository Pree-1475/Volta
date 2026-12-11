import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { usePage } from '../api/client'
import { BlockRenderer } from '../blocks/BlockRenderer'
import { NotFound } from './NotFound'

export function ContentPage() {
  const { pageSlug } = useParams()
  const [params] = useSearchParams()
  const previewToken = params.get('preview')
  const isCmsIframe = params.get('cms-preview') === '1'
  const [liveBlocks, setLiveBlocks] = useState(null)
  const { data, loading, error } = usePage(pageSlug, previewToken)

  useEffect(() => {
    if (!isCmsIframe) return
    const onMsg = (e) => {
      if (e.data?.type === 'volta-preview' && Array.isArray(e.data.blocks)) {
        setLiveBlocks(e.data.blocks)
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [isCmsIframe])

  useEffect(() => {
    if (data?.page?.seo?.title) document.title = data.page.seo.title
  }, [data])

  if (loading && !liveBlocks) {
    return <div style={{ minHeight: '60vh', background: 'var(--color-surface, #f8f6f2)' }} aria-busy="true" />
  }
  if ((error || !data) && !liveBlocks) {
    return <NotFound />
  }

  return <BlockRenderer blocks={liveBlocks ?? data?.blocks ?? []} />
}
