import { Link } from 'react-router-dom'
import { formatPrice } from '../../lib/formatPrice.js'

/** Right-hand summary on the basket page. Supports UPI QR checkout and WhatsApp enquiries. */
export default function CartSummary({ itemCount, subtotal, enquiryUrl, paymentsEnabled = false, siteLoading = false }) {
  return (
    <aside className="basket-summary" aria-label="Basket summary">
      <h2 className="basket-summary__title">Order Summary</h2>
      <dl className="basket-summary__rows">
        <div>
          <dt>Total items</dt>
          <dd aria-live="polite">{itemCount}</dd>
        </div>
        {subtotal > 0 && (
          <div>
            <dt>{paymentsEnabled ? 'Subtotal' : 'Estimated value'}</dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
        )}
      </dl>
      <p className="basket-summary__note">
        {paymentsEnabled
          ? 'Pay directly via dynamic UPI QR at checkout, or enquire first on WhatsApp.'
          : 'This is an enquiry basket. We will confirm availability and payment on WhatsApp.'}
      </p>
      <div className="basket-summary__actions">
        {paymentsEnabled && (
          <Link to="/checkout" className="cart-btn cart-btn--primary">Proceed to Checkout</Link>
        )}
        {enquiryUrl ? (
          <a
            href={enquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`cart-btn ${paymentsEnabled ? 'cart-btn--ghost' : 'cart-btn--primary'}`}
          >
            Enquire on WhatsApp
          </a>
        ) : !siteLoading && !paymentsEnabled ? (
          <p className="basket-summary__missing" role="status">Checkout and WhatsApp enquiries are not configured yet.</p>
        ) : null}
      </div>
    </aside>
  )
}
