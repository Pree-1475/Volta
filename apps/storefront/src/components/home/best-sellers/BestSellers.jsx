import SectionHeader from './SectionHeader.jsx'
import ProductCarousel from '../../ui/ProductCarousel.jsx'
import ProductCard from '../../ui/ProductCard.jsx'
import { ROUTES } from '../../../constants/routes.js'
import './BestSellers.css'

const noop = () => {} // stubs: wire to a real wishlist store / cart later

export default function BestSellers({
  products, title = 'Best Sellers', linkLabel = 'Browse Collection', linkHref = ROUTES.bestSellers,
  addToBagVisibility = 'hover', onToggleWishlist = noop, onAddToBag = noop,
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
