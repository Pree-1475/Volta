import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { usePage } from '../api/client.js'
import { useSite } from '../api/SiteContext.jsx'
import { BlockRenderer } from '../blocks/BlockRenderer.jsx'
import { ListingProvider, useListing } from '../blocks/listing/ListingProvider.jsx'
import '../components/ui/ui.css'
import './Collections.css'

function PageTitle() {
  const { title } = useListing()
  const { site } = useSite()
  useEffect(() => {
    document.title = `${title} ${site?.settings?.seo?.titleSuffix || ''}`.trim()
  }, [title, site])
  return null
}

/** The shop page (/collections and /collections/:slug). Its layout is the "collections" page in the CMS. */
export default function Collections() {
  const { slug } = useParams()
  const { data } = usePage('collections')
  // The "featured" rows belong to the main shop page; inside one category they would only push its products down.
  const blocks = (data?.blocks || []).filter((b) => !slug || (b.type !== 'category_grid' && b.type !== 'product_carousel'))
  return (
    <main id="main" tabIndex={-1} className="col-page outline-none">
      <ListingProvider slug={slug}>
        <PageTitle />
        <BlockRenderer blocks={blocks} />
      </ListingProvider>
    </main>
  )
}
