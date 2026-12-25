import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../api/SiteContext.jsx'
import { useEnquiryCart } from '../context/EnquiryCartContext.jsx'
import { cartSubtotal } from '../lib/cartHelpers.js'
import { buildBasketEnquiryUrl } from '../lib/whatsappEnquiry.js'
import CartItem from '../components/cart/CartItem.jsx'
import CartSummary from '../components/cart/CartSummary.jsx'
import '../components/cart/cart.css'

/** The dedicated enquiry basket page (/basket). Uses the same shared cart state as the drawer. */
export default function Basket() {
  const { items, itemCount, updateQuantity, removeItem, clearCart } = useEnquiryCart()
  const { site, loading: siteLoading } = useSite()
  const whatsapp = site?.settings?.contact?.whatsapp || ''
  const paymentsEnabled = Boolean(site?.settings?.payments?.enabled)
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const subtotal = cartSubtotal(items)
  const enquiryUrl = buildBasketEnquiryUrl(items, { whatsapp, origin })

  useEffect(() => {
    const suffix = site?.settings?.seo?.titleSuffix || ''
    document.title = `Enquiry Basket ${suffix}`.trim()
  }, [site])

  return (
    <main id="main" tabIndex={-1} className="basket-page outline-none">
      <div className="basket-page__inner">
        <header className="basket-page__head">
          <p className="basket-page__eyebrow">Enquiry Basket</p>
          <h1 className="basket-page__title">Your <span className="accent">Basket</span></h1>
          {items.length > 0 && (
            <p className="basket-page__count">{itemCount === 1 ? '1 item selected' : `${itemCount} items selected`}</p>
          )}
        </header>

        {items.length === 0 ? (
          <div className="basket-empty">
            <p>Your enquiry basket is empty. Add pieces you would like to know more about, then send one message on WhatsApp or check out via UPI QR.</p>
            <div className="confirm-actions">
              <Link to="/collections" className="cart-btn cart-btn--primary">Continue Shopping</Link>
              <Link to="/track-order" className="cart-btn cart-btn--ghost">Track Order</Link>
            </div>
          </div>
        ) : (
          <div className="basket-layout">
            <section aria-label="Basket items" className="basket-items">
              <div className="basket-items__head">
                <Link to="/collections" className="basket-continue">← Continue Shopping</Link>
                <button type="button" className="basket-clear" onClick={clearCart}>Clear basket</button>
              </div>
              <ul className="basket-list">
                {items.map((item) => (
                  <CartItem key={item.id} item={item} onQuantity={updateQuantity} onRemove={removeItem} />
                ))}
              </ul>
            </section>
            <CartSummary itemCount={itemCount} subtotal={subtotal} enquiryUrl={enquiryUrl} paymentsEnabled={paymentsEnabled} siteLoading={siteLoading} />
          </div>
        )}
      </div>
    </main>
  )
}
