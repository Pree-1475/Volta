import { RichText } from '../RichText.jsx'
import { useListing } from './ListingProvider.jsx'

/** Heading and text under the grid: the collection's own description, or the block's fallback text. */
export default function CollectionStory({ props }) {
  const { title, description } = useListing()
  const body = description || props.fallback
  return (
    <section className="col-seo" aria-label="About this collection">
      <h2 className="col-seo__heading">{props.headingSuffix ? `${title} — ${props.headingSuffix}` : title}</h2>
      {body && <RichText source={body} className="col-seo__text" />}
    </section>
  )
}
