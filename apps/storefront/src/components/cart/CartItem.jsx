import { Link } from 'react-router-dom'
import { cartItemSpecs } from '../../lib/cartHelpers.js'
import { formatPrice } from '../../lib/formatPrice.js'

/** One basket line, shared by the cart drawer and the basket page. */
export default function CartItem({ item, onQuantity, onRemove, onNavigate }) {
  const specs = cartItemSpecs(item)
  const hasPrice = Number.isFinite(item.price) && item.price > 0

  return (
    <li className="cart-item">
      <Link to={item.href} className="cart-item__media" onClick={onNavigate} aria-label={item.name}>
        {item.image ? <img src={item.image} alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true" />}
      </Link>
      <div className="cart-item__body">
        <Link to={item.href} className="cart-item__name" onClick={onNavigate}>{item.name}</Link>
        {specs.length > 0 && (
          <ul className="cart-item__specs">
            {specs.map((spec) => <li key={spec}>{spec}</li>)}
          </ul>
        )}
        <div className="cart-item__row">
          <div className="cart-item__qty" role="group" aria-label={`Quantity for ${item.name}`}>
            <button type="button" onClick={() => onQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= 1} aria-label={`Decrease quantity of ${item.name}`}>−</button>
            <span aria-live="polite" aria-label={`Quantity ${item.quantity}`}>{item.quantity}</span>
            <button type="button" onClick={() => onQuantity(item.id, item.quantity + 1)} aria-label={`Increase quantity of ${item.name}`}>+</button>
          </div>
          {hasPrice && <span className="cart-item__price">{formatPrice(item.price)}</span>}
        </div>
        <button type="button" className="cart-item__remove" onClick={() => onRemove(item.id)}>Remove<span className="sr-only"> {item.name}</span></button>
      </div>
    </li>
  )
}
