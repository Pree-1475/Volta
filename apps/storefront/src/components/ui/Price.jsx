import { formatPrice } from '../../lib/formatPrice.js'

/** Selling price plus optional struck-through compare-at price. */
export default function Price({ price, compareAtPrice, from = false }) {
  return (
    <p className="price">
      <span className="price__now">{from && <span className="price__from">From </span>}{formatPrice(price)}</span>
      {compareAtPrice != null && (
        <>
          {' '}
          <s className="price__was"><span className="sr-only">Original price </span>{formatPrice(compareAtPrice)}</s>
        </>
      )}
    </p>
  )
}
