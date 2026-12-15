import { useListing } from './ListingProvider.jsx'

/** Banner image with the page title and quick links that pick a category. */
export default function ListingHero({ props }) {
  const { activeCategory, setActiveCategory } = useListing()
  const { image, title, quickLinks = [], imagePosition } = props
  return (
    <section className="col-hero" aria-label="Collections">
      {image && <img src={image.src} srcSet={image.srcSet} sizes="100vw" alt={image.alt} className="col-hero__img" style={imagePosition ? { objectPosition: imagePosition } : undefined} decoding="async" />}
      <div className="col-hero__scrim" aria-hidden="true" />
      <div className="col-hero__inner">
        <h1 className="col-hero__title">{title}</h1>
        <div className="col-hero__links" role="navigation" aria-label="Quick categories">
          {quickLinks.map((q) => (
            <button key={q.categorySlug} type="button" className={`col-hero__link${activeCategory === q.categorySlug ? ' is-active' : ''}`} onClick={() => setActiveCategory(q.categorySlug)}>
              <span className="col-hero__link-name">{q.label}</span>
              <span className="col-hero__link-desc">{q.description}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
