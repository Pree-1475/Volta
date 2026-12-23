import { formatPrice } from '../../lib/formatPrice.js'

/** Right-hand summary on the basket page. It is an enquiry summary, not a checkout. */
export default function CartSummary({ itemCount, subtotal, enquiryUrl, siteLoading = false }) {
  return (
    <aside className="basket-summary" aria-label="Enquiry summary">
      <h2 className="basket-summary__title">Enquiry Summary</h2>
      <dl className="basket-summary__rows">
        <div>
          <dt>Total items</dt>
          <dd aria-live="polite">{itemCount}</dd>
        </div>
        {subtotal > 0 && (
          <div>
            <dt>Estimated value</dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
        )}
      </dl>
      <p className="basket-summary__note">This is an enquiry basket, not a checkout. We will confirm availability and payment on WhatsApp.</p>
      {enquiryUrl ? (
        <a href={enquiryUrl} target="_blank" rel="noopener noreferrer" className="cart-btn cart-btn--primary">Send Enquiry on WhatsApp</a>
      ) : !siteLoading ? (
        <p className="basket-summary__missing" role="status">WhatsApp enquiries are not available right now.</p>
      ) : null}
    </aside>
  )
}
