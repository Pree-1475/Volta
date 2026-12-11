import { usePageContent } from '../api/usePageContent'
import { BlockRenderer } from '../blocks/BlockRenderer'
import ScrollChain from '../components/layout/ScrollChain'
import { PageSkeleton } from './PageSkeleton'
import { usePageMeta } from './usePageMeta'

/** The homepage: whatever blocks the "home" page holds in the CMS. */
export function Home() {
  const { blocks, page, loading, preview } = usePageContent('home')
  usePageMeta(page)
  if (loading) return <PageSkeleton />
  return (
    <main id="main" tabIndex={-1} className="outline-none" style={{ background: 'var(--color-surface-page)' }}>
      <ScrollChain pendant="bolt" />
      <BlockRenderer blocks={blocks} preview={preview} />
    </main>
  )
}
