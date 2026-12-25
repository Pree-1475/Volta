import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../api/client.js'
import { useSite } from '../api/SiteContext.jsx'
import { cartItemSpecs } from '../lib/cartHelpers.js'
import { formatPrice } from '../lib/formatPrice.js'
import { clearRecentOrders, loadRecentOrders, removeRecentOrder, saveRecentOrder } from '../lib/orderStorage.js'
import { buildOrderWhatsAppUrl } from '../lib/whatsappEnquiry.js'
import '../components/cart/cart.css'

const STATUS_LABELS = {
  pending_payment: 'Pending Payment',
  payment_submitted: 'Order Placed — Payment Under Verification',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  cancelled: 'Cancelled',
}

function StatusBadge({ status }) {
  const isGood = status === 'confirmed' || status === 'shipped'
  const isBad = status === 'cancelled'
  const cls = isGood
    ? 'checkout-status-pill checkout-status-pill--ok'
    : isBad
      ? 'checkout-status-pill checkout-status-pill--bad'
      : 'checkout-status-pill'
  return <span className={cls}>{STATUS_LABELS[status] || status}</span>
}

export default function TrackOrder() {
  const { site } = useSite()
  const [searchParams] = useSearchParams()
  const whatsapp = site?.settings?.contact?.whatsapp || ''

  const [orderNumber, setOrderNumber] = useState(() => (searchParams.get('order') || '').trim())
  const [contact, setContact] = useState('')
  const [recent, setRecent] = useState(() => loadRecentOrders())
  const [activeOrder, setActiveOrder] = useState(null)
  const [activeToken, setActiveToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const suffix = site?.settings?.seo?.titleSuffix || ''
    document.title = `Track Order ${suffix}`.trim()
  }, [site])

  const submitLookup = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiFetch('/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderNumber: orderNumber.trim(), contact: contact.trim() }),
      })
      setActiveOrder(res.order)
      setActiveToken(res.orderToken)
      setRecent(saveRecentOrder({ ...res.order, orderToken: res.orderToken, source: 'checked' }))
    } catch (err) {
      setError(err?.message || 'No order matched that Order ID and email or phone.')
    } finally {
      setLoading(false)
    }
  }

  const openRecent = async (entry) => {
    setError('')
    setLoading(true)
    try {
      const data = await apiFetch(
        `/orders/${encodeURIComponent(entry.orderNumber)}?token=${encodeURIComponent(entry.orderToken)}`,
      )
      setActiveOrder(data)
      setActiveToken(entry.orderToken)
      setOrderNumber(data.orderNumber)
      setRecent(saveRecentOrder({ ...data, orderToken: entry.orderToken, source: entry.source }))
    } catch {
      setOrderNumber(entry.orderNumber)
      setError(`Session expired for ${entry.orderNumber}. Enter your email or phone above to fetch it again.`)
    } finally {
      setLoading(false)
    }
  }

  const onRemoveRecent = (num) => {
    setRecent(removeRecentOrder(num))
    if (activeOrder?.orderNumber === num) {
      setActiveOrder(null)
      setActiveToken('')
    }
  }

  const onClearRecent = () => {
    setRecent(clearRecentOrders())
  }

  const resumePayment = () => {
    if (!activeOrder || !activeToken) return
    try {
      window.sessionStorage.setItem(
        'volta:active-order',
        JSON.stringify({ orderNumber: activeOrder.orderNumber, orderToken: activeToken }),
      )
    } catch { /* ignore */ }
  }

  const waUrl = activeOrder ? buildOrderWhatsAppUrl(activeOrder, whatsapp) : null

  return (
    <main id="main" tabIndex={-1} className="basket-page outline-none">
      <div className="basket-page__inner">
        <header className="basket-page__head">
          <p className="basket-page__eyebrow">Orders</p>
          <h1 className="basket-page__title">Track Your <span className="accent">Order</span></h1>
        </header>

        <div className="basket-layout">
          <div className="track-stack">
            <section className="checkout-card" aria-label="Track order lookup">
              <div className="checkout-step-head">
                <h2 className="checkout-card__title">Look up an order</h2>
                <p className="checkout-card__sub">Enter your Order ID along with the email or phone number used at checkout.</p>
              </div>

              <form className="checkout-form" onSubmit={submitLookup}>
                <div className="checkout-form__grid">
                  <div className="checkout-field checkout-field--full">
                    <label htmlFor="track-order-id">Order ID *</label>
                    <input
                      id="track-order-id"
                      type="text"
                      required
                      minLength={4}
                      maxLength={40}
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                      placeholder="e.g. VES-20261225-A1B2C3"
                      autoComplete="off"
                    />
                    <p className="checkout-field__hint">
                      Check the confirmation email sent to you when you submitted your payment for your Order ID.
                    </p>
                  </div>

                  <div className="checkout-field checkout-field--full">
                    <label htmlFor="track-contact">Email or Phone *</label>
                    <input
                      id="track-contact"
                      type="text"
                      required
                      minLength={5}
                      maxLength={200}
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="you@example.com or 10-digit phone number"
                    />
                  </div>
                </div>

                {error && <p role="alert" className="checkout-error">{error}</p>}

                <div className="checkout-form__foot">
                  <Link to="/collections" className="basket-continue">← Continue Shopping</Link>
                  <button type="submit" className="cart-btn cart-btn--primary" disabled={loading}>
                    {loading ? 'Checking…' : 'Track Order'}
                  </button>
                </div>
              </form>
            </section>

            {activeOrder && (
              <section className="checkout-card" aria-label={`Details for ${activeOrder.orderNumber}`}>
                <StatusBadge status={activeOrder.status} />
                <h2 className="checkout-card__title">Order {activeOrder.orderNumber}</h2>
                <p className="checkout-card__sub">
                  Placed on {new Date(activeOrder.createdAt).toLocaleString()} for <strong>{activeOrder.customerName}</strong>
                </p>

                <dl className="confirm-grid">
                  <div>
                    <dt>Total Amount</dt>
                    <dd><strong>{formatPrice(activeOrder.total)}</strong></dd>
                  </div>
                  <div>
                    <dt>UPI Transaction ID / UTR</dt>
                    <dd><code>{activeOrder.upiTransactionId || 'Not submitted yet'}</code></dd>
                  </div>
                  <div>
                    <dt>Contact</dt>
                    <dd>{activeOrder.customerEmail}<br />{activeOrder.customerPhone}</dd>
                  </div>
                  <div>
                    <dt>Delivery Address</dt>
                    <dd>{activeOrder.shippingAddress}, {activeOrder.city}, {activeOrder.state} — {activeOrder.pincode}</dd>
                  </div>
                  {activeOrder.adminNote && (
                    <div className="checkout-field--full">
                      <dt>Store Update / Tracking Note</dt>
                      <dd>{activeOrder.adminNote}</dd>
                    </div>
                  )}
                </dl>

                <ul className="checkout-items">
                  {(activeOrder.items || []).map((item) => {
                    const specs = cartItemSpecs({ ...item, variant: item.variant ?? item.variantLabel })
                    return (
                      <li key={item.id} className="checkout-items__row">
                        <div>
                          <p className="checkout-items__name">{item.productName}</p>
                          {specs.length > 0 && <p className="checkout-items__meta">{specs.join(' · ')}</p>}
                          <p className="checkout-items__meta">Qty: {item.quantity}</p>
                        </div>
                        <span className="checkout-items__price">{formatPrice(item.lineTotal)}</span>
                      </li>
                    )
                  })}
                </ul>

                <div className="confirm-actions" style={{ marginTop: 20 }}>
                  {activeOrder.status === 'pending_payment' && (
                    <Link to="/checkout" className="cart-btn cart-btn--primary" onClick={resumePayment}>
                      Complete UPI Payment
                    </Link>
                  )}
                  {waUrl && (
                    <a href={waUrl} target="_blank" rel="noopener noreferrer" className="cart-btn cart-btn--ghost">
                      Send Order on WhatsApp
                    </a>
                  )}
                </div>
              </section>
            )}
          </div>

          <aside className="basket-summary" aria-label="Recent orders and checks">
            <div className="recent-orders__head">
              <h2 className="basket-summary__title">Recent Checks</h2>
              {recent.length > 0 && (
                <button type="button" className="basket-clear" onClick={onClearRecent}>Clear</button>
              )}
            </div>
            {recent.length === 0 ? (
              <p className="basket-summary__note" style={{ marginTop: 12 }}>
                Orders you place or check on this browser will appear here for one-click access.
              </p>
            ) : (
              <ul className="recent-orders__list">
                {recent.map((entry) => {
                  const isSelected = activeOrder?.orderNumber === entry.orderNumber
                  return (
                    <li key={entry.orderNumber} className={`recent-order${isSelected ? ' is-selected' : ''}`}>
                      <button type="button" className="recent-order__btn" onClick={() => openRecent(entry)}>
                        <div className="recent-order__top">
                          <strong>{entry.orderNumber}</strong>
                          <span>{formatPrice(entry.total)}</span>
                        </div>
                        <div className="recent-order__meta">
                          <span>{entry.source === 'ordered' ? 'Placed here' : 'Checked recently'}</span>
                          <span>{STATUS_LABELS[entry.status] || entry.status}</span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="recent-order__remove"
                        aria-label={`Remove ${entry.orderNumber} from recent checks`}
                        onClick={() => onRemoveRecent(entry.orderNumber)}
                      >
                        ×
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </aside>
        </div>
      </div>
    </main>
  )
}
