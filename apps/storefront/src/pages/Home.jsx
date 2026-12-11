import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { usePage } from '../api/client'
import { BlockRenderer } from '../blocks/BlockRenderer'
import ScrollChain from '../components/layout/ScrollChain'
import { getLenis } from '../lenis.js'

export function Home() {
  const [params] = useSearchParams()
  const previewToken = params.get('preview')
  const isCmsIframe = params.get('cms-preview') === '1'
  const [liveBlocks, setLiveBlocks] = useState(null)
  const { data, loading, error } = usePage('home', previewToken)
  const lenis = getLenis()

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

  const blocks = liveBlocks ?? data?.blocks ?? []

  useEffect(() => {
    if (!blocks.length) return
    const t = setTimeout(() => {
      ScrollTrigger.refresh()
      lenis?.resize?.()
    }, 60)
    return () => clearTimeout(t)
  }, [blocks, lenis])

  if (loading && !liveBlocks) {
    return <div style={{ minHeight: '100vh', background: 'var(--color-surface, #f8f6f2)' }} aria-busy="true" />
  }
  if (error && !liveBlocks) {
    return <div style={{ padding: 64, textAlign: 'center' }}>Unable to load page.</div>
  }

  return (
    <>
      <ScrollChain pendant="bolt" />
      <BlockRenderer blocks={blocks} />
    </>
  )
}
