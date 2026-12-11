import { Link } from 'react-router-dom'
import { useLabel } from '../../../api/SiteContext.jsx'
import { formatPrice } from '../../../lib/formatPrice.js'

const Arrow = () => (
  <svg className="idols-arrow" width="14" height="10" viewBox="0 0 14 10" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M0 5h12M8 1l4 4-4 4" /></svg>
)

/** Bordered 50/50 spotlight (stacked and centred on mobile). */
export default function FeaturedIdol({ idol }) {
  const { kicker, name, href, price, specLine, image } = idol
  const viewProduct = useLabel('viewProduct')
  return (
    <article className="fidol">
      <div className="fidol__media">
        <img src={image.src} alt={image.alt} width={image.width || 1400} height={image.height || 850} loading="lazy" decoding="async" draggable="false" />
      </div>
      <div className="fidol__body">
        <p className="fidol__kicker">{kicker}</p>
        <h3 className="fidol__title">{name}</h3>
        <div className="fidol__meta">
          <span className="fidol__price">{formatPrice(price)}</span>
          <span className="fidol__spec">{specLine}</span>
        </div>
        <Link to={href} className="idols-cta">{viewProduct} <Arrow /></Link>
      </div>
    </article>
  )
}
