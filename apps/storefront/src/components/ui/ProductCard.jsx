import { memo, useEffect, useState } from 'react'
import { usePrefersReduced } from '../../hooks.js'
import { Link } from 'react-router-dom'
import NewBadge from './NewBadge.jsx'
import WishlistButton from './WishlistButton.jsx'
import AddToBagButton from './AddToBagButton.jsx'
import Price from './Price.jsx'

const CYCLE_MS = 2000 // how long each photo of the same product stays

/**
 * Compact product card. One link per card (stretched over the whole card via ::after);
 * the wishlist and bag buttons are siblings of the link, never nested inside it.
 * addToBagVisibility: 'hover' (revealed on hover/focus, always on touch) | 'always'
 */
function ProductCard({ product, addToBagVisibility = 'hover', isWishlisted, onToggleWishlist, onAddToBag, imageSizes, eager = false }) {
  const { id, name, href, image, images, price, priceFrom, compareAtPrice, badge } = product
  const photos = images?.length ? images : [image]
  const reduced = usePrefersReduced()
  const [active, setActive] = useState(0)
  useEffect(() => {
    if (reduced || photos.length < 2) return undefined
    const t = setInterval(() => { if (!document.hidden) setActive((a) => (a + 1) % photos.length) }, CYCLE_MS)
    return () => clearInterval(t)
  }, [reduced, photos.length])
  return (
    <li className="pcard" data-bag={addToBagVisibility}>
      <div className="pcard__media">
        {photos.map((img, i) => (
          <img key={img.src} className={`pcard__img${i === active ? ' is-active' : ''}`} src={img.src} srcSet={img.srcSet} sizes={img.srcSet ? imageSizes : undefined} alt={i === active ? img.alt : ''} aria-hidden={i === active ? undefined : true} width="500" height="500" loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false" />
        ))}
        {badge === 'new' && <NewBadge />}
        {onToggleWishlist && <WishlistButton productId={id} name={name} isWishlisted={isWishlisted} onToggle={onToggleWishlist} />}
        {onAddToBag && <AddToBagButton productId={id} name={name} onAddToBag={onAddToBag} />}
      </div>
      <h3 className="pcard__name"><Link to={href} className="pcard__link">{name}</Link></h3>
      <Price price={price} compareAtPrice={compareAtPrice} from={priceFrom} />
    </li>
  )
}
export default memo(ProductCard)
