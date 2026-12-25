import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { apiFetch } from '../api/client.js'
import { useSite } from '../api/SiteContext.jsx'
import { useEnquiryCart } from '../context/EnquiryCartContext.jsx'
import { cartItemSpecs, cartSubtotal } from '../lib/cartHelpers.js'
import { formatPrice } from '../lib/formatPrice.js'
import { getOrderToken, saveRecentOrder } from '../lib/orderStorage.js'
import { buildOrderWhatsAppUrl } from '../lib/whatsappEnquiry.js'
import '../components/cart/cart.css'

const ACTIVE_ORDER_KEY = 'volta:active-order'
const ORDER_TOKEN_PREFIX = 'volta:order-token:'

function readSessionJson(key) {
  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeSessionJson(key, value) {
  try {
    if (value == null) window.sessionStorage.removeItem(key)
    else window.sessionStorage.setItem(key, JSON.stringify(value))
  } catch { /* ignore storage restrictions */ }
}

function OrderSummaryPanel({ items, subtotal, title = 'Order Summary' }) {
  return (
    <aside className="basket-summary" aria-label={title}>
      <h2 className="basket-summary__title">{title}</h2>
      <ul className="checkout-items">
        {items.map((item) => {
          const specs = cartItemSpecs({ ...item, variant: item.variant ?? item.variantLabel })
          const unit = item.unitPrice ?? item.price
          const line = item.lineTotal ?? (Number.isFinite(unit) ? unit * item.quantity : null)
          return (
            <li key={item.id} className="checkout-items__row">
              <div>
                <p className="checkout-items__name">{item.productName || item.name}</p>
                {specs.length > 0 && <p className="checkout-items__meta">{specs.join(' · ')}</p>}
                <p className="checkout-items__meta">Qty: {item.quantity}</p>
              </div>
              {Number.isFinite(line) && <span className="checkout-items__price">{formatPrice(line)}</span>}
            </li>
          )
        })}
      </ul>
      <dl className="basket-summary__rows">
        <div>
          <dt>Total payable</dt>
          <dd><strong>{formatPrice(subtotal)}</strong></dd>
        </div>
      </dl>
    </aside>
  )
}

function UpiPaymentStep({ order, orderToken, onConfirmed, onBack }) {
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [transactionId, setTransactionId] = useState('')
  const [copied, setCopied] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (!order?.upiUri) return undefined
    QRCode.toDataURL(order.upiUri, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#141210', light: '#FFFFFF' },
    })
      .then((url) => { if (active) setQrDataUrl(url) })
      .catch(() => { if (active) setQrDataUrl('') })
    return () => { active = false }
  }, [order?.upiUri])

  const copyVpa = async () => {
    try {
      await navigator.clipboard.writeText(order.upiVpa)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable */ }
  }

  const submitUtr = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const confirmed = await apiFetch(`/orders/${encodeURIComponent(order.orderNumber)}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ token: orderToken, transactionId }),
      })
      onConfirmed(confirmed)
    } catch (err) {
      setError(err?.message || 'Could not confirm order. Check your Transaction ID and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="basket-layout">
      <section className="checkout-card" aria-label="Scan and pay via UPI">
        <div className="checkout-step-head">
          <p className="checkout-step-tag">Step 2 of 2 · Dynamic UPI QR</p>
          <h2 className="checkout-card__title">Scan &amp; Pay {formatPrice(order.total)}</h2>
          <p className="checkout-card__sub">
            Order <strong>{order.orderNumber}</strong> is created. Scan the QR code below with Google Pay, PhonePe, Paytm, or any UPI app, then enter your Transaction ID (UTR) to place the order.
          </p>
        </div>

        <div className="upi-box">
          <div className="upi-qr">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={`UPI QR code to pay ${formatPrice(order.total)} to ${order.upiPayeeName}`} width="240" height="240" />
            ) : (
              <div className="upi-qr__placeholder">Generating QR…</div>
            )}
          </div>
          <div className="upi-details">
            <p className="upi-details__amount">{formatPrice(order.total)}</p>
            <p className="upi-details__payee">Paying to <strong>{order.upiPayeeName}</strong></p>
            <div className="upi-vpa-row">
              <code>{order.upiVpa}</code>
              <button type="button" className="checkout-link-btn" onClick={copyVpa}>
                {copied ? 'Copied' : 'Copy UPI ID'}
              </button>
            </div>
            <a href={order.upiUri} className="cart-btn cart-btn--ghost upi-app-btn">Open UPI App</a>
          </div>
        </div>

        <form className="utr-form" onSubmit={submitUtr}>
          <div className="checkout-field">
            <label htmlFor="utr-input">UPI Transaction ID / UTR *</label>
            <input
              id="utr-input"
              type="text"
              required
              minLength={6}
              maxLength={60}
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. 436012345678"
              autoComplete="off"
            />
            <p className="checkout-field__hint">
              After paying, copy the 12-digit UTR / UPI Ref ID from your payment confirmation screen.
            </p>
          </div>
          {error && <p role="alert" className="checkout-error">{error}</p>}
          <div className="utr-form__actions">
            <button type="submit" className="cart-btn cart-btn--primary" disabled={submitting}>
              {submitting ? 'Confirming…' : 'Confirm Order'}
            </button>
            <button type="button" className="checkout-link-btn" onClick={onBack}>
              Edit delivery details
            </button>
          </div>
        </form>
      </section>

      <OrderSummaryPanel items={order.items} subtotal={order.total} title="Order Summary" />
    </div>
  )
}

function OrderConfirmedView({ order, whatsapp }) {
  const waUrl = buildOrderWhatsAppUrl(order, whatsapp)

  return (
    <div className="basket-layout">
      <section className="checkout-card" aria-label="Order confirmation">
        <p className="checkout-status-pill">Payment Under Verification</p>
        <h2 className="checkout-card__title">Order Placed — Payment Under Verification</h2>
        <p className="checkout-card__sub">
          Thank you, <strong>{order.customerName}</strong>. We have received your order <strong>{order.orderNumber}</strong> and your UPI payment reference. Our team will verify the transaction and confirm dispatch shortly.{order.customerEmail ? <> An email update has been sent to <strong>{order.customerEmail}</strong>.</> : null}
        </p>

        <dl className="confirm-grid">
          <div>
            <dt>Order Number</dt>
            <dd><strong>{order.orderNumber}</strong></dd>
          </div>
          <div>
            <dt>Transaction ID / UTR</dt>
            <dd><code>{order.upiTransactionId || '—'}</code></dd>
          </div>
          <div>
            <dt>Amount Paid</dt>
            <dd><strong>{formatPrice(order.total)}</strong></dd>
          </div>
          <div>
            <dt>Delivery Address</dt>
            <dd>{order.shippingAddress}, {order.city}, {order.state} — {order.pincode}</dd>
          </div>
        </dl>

        <div className="confirm-actions">
          {waUrl && (
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="cart-btn cart-btn--primary">
              Send Order on WhatsApp
            </a>
          )}
          <Link to="/track-order" className={`cart-btn ${waUrl ? 'cart-btn--ghost' : 'cart-btn--primary'}`}>
            Track Order
          </Link>
          <Link to="/collections" className="cart-btn cart-btn--ghost">
            Continue Shopping
          </Link>
        </div>
      </section>

      <OrderSummaryPanel items={order.items} subtotal={order.total} title="Items Ordered" />
    </div>
  )
}

export default function Checkout() {
  const { orderNumber: routeOrderNumber } = useParams()
  const navigate = useNavigate()
  const { items, clearCart } = useEnquiryCart()
  const { site, loading: siteLoading } = useSite()
  const paymentsEnabled = Boolean(site?.settings?.payments?.enabled)
  const whatsapp = site?.settings?.contact?.whatsapp || ''

  const [order, setOrder] = useState(null)
  const [orderToken, setOrderToken] = useState('')
  const [loadingOrder, setLoadingOrder] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    shippingAddress: '',
    city: '',
    state: '',
    pincode: '',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const subtotal = cartSubtotal(items)

  useEffect(() => {
    const suffix = site?.settings?.seo?.titleSuffix || ''
    document.title = `${routeOrderNumber ? 'Order Confirmation' : 'Checkout'} ${suffix}`.trim()
  }, [site, routeOrderNumber])

  // Restore either the route's confirmed order or an in-progress pending payment order.
  useEffect(() => {
    if (routeOrderNumber) {
      const token = getOrderToken(routeOrderNumber)
      if (!token) {
        setLoadError('Order session not found on this browser. Use Track Order with your Order ID and email or phone to view it.')
        return
      }
      setLoadingOrder(true)
      setLoadError('')
      apiFetch(`/orders/${encodeURIComponent(routeOrderNumber)}?token=${encodeURIComponent(token)}`)
        .then((data) => {
          setOrder(data)
          setOrderToken(token)
          saveRecentOrder({ ...data, orderToken: token, source: 'ordered' })
        })
        .catch((err) => setLoadError(err?.message || 'Unable to load order.'))
        .finally(() => setLoadingOrder(false))
      return
    }

    const active = readSessionJson(ACTIVE_ORDER_KEY)
    if (active?.orderNumber && active?.orderToken) {
      setLoadingOrder(true)
      apiFetch(`/orders/${encodeURIComponent(active.orderNumber)}?token=${encodeURIComponent(active.orderToken)}`)
        .then((data) => {
          if (data.status === 'pending_payment') {
            setOrder(data)
            setOrderToken(active.orderToken)
          } else {
            writeSessionJson(ACTIVE_ORDER_KEY, null)
          }
        })
        .catch(() => writeSessionJson(ACTIVE_ORDER_KEY, null))
        .finally(() => setLoadingOrder(false))
    }
  }, [routeOrderNumber])

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const submitDetails = async (e) => {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId || null,
          variantLabel: item.variant || null,
          options: item.options || {},
          quantity: item.quantity,
        })),
      }
      const res = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      writeSessionJson(ACTIVE_ORDER_KEY, { orderNumber: res.order.orderNumber, orderToken: res.orderToken })
      try {
        window.sessionStorage.setItem(`${ORDER_TOKEN_PREFIX}${res.order.orderNumber}`, res.orderToken)
      } catch { /* ignore */ }
      saveRecentOrder({ ...res.order, orderToken: res.orderToken, source: 'ordered' })
      setOrder(res.order)
      setOrderToken(res.orderToken)
    } catch (err) {
      setFormError(err?.message || 'Could not start checkout. Please check your details.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmed = (confirmedOrder) => {
    writeSessionJson(ACTIVE_ORDER_KEY, null)
    try {
      window.sessionStorage.setItem(`${ORDER_TOKEN_PREFIX}${confirmedOrder.orderNumber}`, orderToken)
    } catch { /* ignore */ }
    saveRecentOrder({ ...confirmedOrder, orderToken, source: 'ordered' })
    setOrder(confirmedOrder)
    clearCart()
    navigate(`/order/${encodeURIComponent(confirmedOrder.orderNumber)}`, { replace: true })
  }

  const handleBackToDetails = () => {
    writeSessionJson(ACTIVE_ORDER_KEY, null)
    setOrder(null)
    setOrderToken('')
  }

  return (
    <main id="main" tabIndex={-1} className="basket-page outline-none">
      <div className="basket-page__inner">
        <header className="basket-page__head">
          <p className="basket-page__eyebrow">{routeOrderNumber || (order && order.status !== 'pending_payment') ? 'Order Confirmation' : 'UPI QR Checkout'}</p>
          <h1 className="basket-page__title">
            {routeOrderNumber || (order && order.status !== 'pending_payment') ? (
              <>Thank <span className="accent">You</span></>
            ) : (
              <>Complete Your <span className="accent">Order</span></>
            )}
          </h1>
        </header>

        {loadingOrder ? (
          <div className="basket-empty"><p>Loading order details…</p></div>
        ) : loadError ? (
          <div className="basket-empty">
            <p>{loadError}</p>
            <div className="confirm-actions">
              <Link to="/track-order" className="cart-btn cart-btn--primary">Track Order</Link>
              <Link to="/collections" className="cart-btn cart-btn--ghost">Continue Shopping</Link>
            </div>
          </div>
        ) : order && order.status !== 'pending_payment' ? (
          <OrderConfirmedView order={order} whatsapp={whatsapp} />
        ) : order && order.status === 'pending_payment' ? (
          <UpiPaymentStep order={order} orderToken={orderToken} onConfirmed={handleConfirmed} onBack={handleBackToDetails} />
        ) : !siteLoading && !paymentsEnabled ? (
          <div className="basket-empty">
            <p>UPI QR checkout is not enabled right now. You can still review your basket or send an enquiry on WhatsApp.</p>
            <Link to="/basket" className="cart-btn cart-btn--primary">Back to Basket</Link>
          </div>
        ) : items.length === 0 ? (
          <div className="basket-empty">
            <p>Your basket is empty. Add pieces first before checking out.</p>
            <Link to="/collections" className="cart-btn cart-btn--primary">Browse Jewellery</Link>
          </div>
        ) : (
          <div className="basket-layout">
            <section className="checkout-card" aria-label="Delivery details">
              <div className="checkout-step-head">
                <p className="checkout-step-tag">Step 1 of 2 · Delivery Details</p>
                <h2 className="checkout-card__title">Where should we deliver?</h2>
                <p className="checkout-card__sub">Enter your delivery details to generate your dynamic UPI QR code.</p>
              </div>

              <form className="checkout-form" onSubmit={submitDetails}>
                <div className="checkout-form__grid">
                  <div className="checkout-field">
                    <label htmlFor="co-name">Full name *</label>
                    <input id="co-name" type="text" required minLength={2} maxLength={120} value={form.customerName} onChange={setField('customerName')} autoComplete="name" />
                  </div>
                  <div className="checkout-field">
                    <label htmlFor="co-phone">Phone / WhatsApp *</label>
                    <input id="co-phone" type="tel" required value={form.customerPhone} onChange={setField('customerPhone')} placeholder="+91 98765 43210" autoComplete="tel" />
                  </div>
                  <div className="checkout-field checkout-field--full">
                    <label htmlFor="co-email">Email *</label>
                    <input id="co-email" type="email" required value={form.customerEmail} onChange={setField('customerEmail')} placeholder="you@example.com" autoComplete="email" />
                  </div>
                  <div className="checkout-field checkout-field--full">
                    <label htmlFor="co-address">Delivery address *</label>
                    <textarea id="co-address" required minLength={5} maxLength={500} rows={3} value={form.shippingAddress} onChange={setField('shippingAddress')} placeholder="House/flat no., street, landmark" autoComplete="street-address" />
                  </div>
                  <div className="checkout-field">
                    <label htmlFor="co-city">City *</label>
                    <input id="co-city" type="text" required minLength={2} maxLength={100} value={form.city} onChange={setField('city')} autoComplete="address-level2" />
                  </div>
                  <div className="checkout-field">
                    <label htmlFor="co-state">State *</label>
                    <input id="co-state" type="text" required minLength={2} maxLength={100} value={form.state} onChange={setField('state')} autoComplete="address-level1" />
                  </div>
                  <div className="checkout-field">
                    <label htmlFor="co-pincode">Pincode *</label>
                    <input id="co-pincode" type="text" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required value={form.pincode} onChange={setField('pincode')} placeholder="6-digit pincode" autoComplete="postal-code" />
                  </div>
                  <div className="checkout-field checkout-field--full">
                    <label htmlFor="co-notes">Order note (optional)</label>
                    <input id="co-notes" type="text" maxLength={400} value={form.notes} onChange={setField('notes')} placeholder="Gift wrapping, delivery preference, etc." />
                  </div>
                </div>

                {formError && <p role="alert" className="checkout-error">{formError}</p>}

                <div className="checkout-form__foot">
                  <Link to="/basket" className="basket-continue">← Back to Basket</Link>
                  <button type="submit" className="cart-btn cart-btn--primary" disabled={submitting}>
                    {submitting ? 'Generating QR…' : 'Continue to UPI Payment'}
                  </button>
                </div>
              </form>
            </section>

            <OrderSummaryPanel
              items={items.map((it) => ({ ...it, productName: it.name }))}
              subtotal={subtotal}
            />
          </div>
        )}
      </div>
    </main>
  )
}
