import CategoryCard from './CategoryCard.jsx'
import './ShopByCategory.css'

export default function ShopByCategory({ categories, eyebrow = 'Shop by Category', heading = 'Explore Our Collections' }) {
  return (
    <section className="sbc" aria-labelledby="sbc-heading">
      <div className="sbc__inner">
        <div className="sbc__head">
          <p className="sbc__eyebrow"><span className="sbc__rule" aria-hidden="true" />{eyebrow}<span className="sbc__rule" aria-hidden="true" /></p>
          <h2 id="sbc-heading" className="sbc__heading">{heading}</h2>
        </div>
        <div className="sbc__scroller">
          <ul className="sbc__list">
            {categories.map((c) => <CategoryCard key={c.slug} category={c} />)}
          </ul>
        </div>
      </div>
    </section>
  )
}
