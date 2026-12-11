import { useParams } from 'react-router-dom'
import { usePageContent } from '../api/usePageContent'
import { BlockRenderer } from '../blocks/BlockRenderer'
import { NotFound } from './NotFound'
import { PageSkeleton } from './PageSkeleton'
import { usePageMeta } from './usePageMeta'

/** Any other CMS page (/about, /contact, ...). An unpublished or unknown slug shows the 404 page. */
export function ContentPage() {
  const { pageSlug } = useParams()
  const { blocks, page, loading, notFound, preview } = usePageContent(pageSlug)
  usePageMeta(page)
  if (loading) return <PageSkeleton />
  if (notFound) return <NotFound />
  return (
    <main id="main" tabIndex={-1} className="outline-none" style={{ background: 'var(--color-surface-page)', paddingTop: 'var(--section-pad-y)' }}>
      <BlockRenderer blocks={blocks} preview={preview} />
    </main>
  )
}
