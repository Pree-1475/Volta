import SectionHeader from './SectionHeader.jsx'
import ProductCarousel from '../../ui/ProductCarousel.jsx'
import ProductCard from '../../ui/ProductCard.jsx'
import './BestSellers.css'


export default function BestSellers({
  products, title, linkLabel, linkHref,
  addToBagVisibility = 'hover', onToggleWishlist, onAddToBag,
}) {
  return (
    <section className="bs" aria-labelledby="bs-title">
      <div className="bs__inner">
        <SectionHeader id="bs-title" title={title} linkLabel={linkLabel} linkHref={linkHref} />
        <ProductCarousel label="Best sellers">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} addToBagVisibility={addToBagVisibility} onToggleWishlist={onToggleWishlist} onAddToBag={onAddToBag} />
          ))}
        </ProductCarousel>
      </div>
    </section>
  )
}
