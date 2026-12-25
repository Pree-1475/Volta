import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../../api/SiteContext.jsx'
import { useEnquiryCart } from '../../context/EnquiryCartContext.jsx'
import { getLenis } from '../../lenis.js'
import CartItem from './CartItem.jsx'
import './cart.css'

/** Slide-in basket drawer. Focus is trapped while open and returned to the button that opened it. */
export default function CartDrawer() {
  const { site } = useSite()
  const paymentsEnabled = Boolean(site?.settings?.payments?.enabled)
  const { items, itemCount, drawerOpen, closeDrawer, updateQuantity, removeItem } = useEnquiryCart()
  const panel = useRef(null)
  const opener = useRef(null)

  useEffect(() => {
    if (!drawerOpen) return undefined
    opener.current = document.activeElement
    const lenis = getLenis()
    lenis?.stop()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusables = () => Array.from(panel.current?.querySelectorAll('a[href], button:not([disabled])') || [])
    const timer = setTimeout(() => (panel.current?.querySelector('[data-autofocus]') || focusables()[0])?.focus(), 60)
    const onKey = (e) => {
      if (e.key === 'Escape') {
        closeDrawer()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (!list.length) return
      const first = list[0]
      const last = list[list.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      lenis?.start()
      opener.current?.focus?.()
    }
  }, [drawerOpen, closeDrawer])

  return (
    <div className={`cart-drawer${drawerOpen ? ' is-open' : ''}`} aria-hidden={!drawerOpen}>
      <div className="cart-drawer__backdrop" onClick={closeDrawer} />
      <aside ref={panel} className="cart-drawer__panel" role="dialog" aria-modal="true" aria-label="Enquiry basket" hidden={!drawerOpen}>
        <header className="cart-drawer__head">
          <div>
            <h2 className="cart-drawer__title">Your Enquiry Basket</h2>
            <p className="cart-drawer__count">{itemCount === 1 ? '1 item' : `${itemCount} items`}</p>
          </div>
          <button type="button" data-autofocus className="cart-drawer__close" aria-label="Close enquiry basket" onClick={closeDrawer}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5 5 19" /></svg>
          </button>
        </header>

        {items.length === 0 ? (
          <div className="cart-drawer__empty">
            <p>Your enquiry basket is empty.</p>
            <button type="button" className="cart-btn cart-btn--primary" onClick={closeDrawer}>Continue Shopping</button>
          </div>
        ) : (
          <>
            <ul className="cart-drawer__list">
              {items.map((item) => (
                <CartItem key={item.id} item={item} onQuantity={updateQuantity} onRemove={removeItem} onNavigate={closeDrawer} />
              ))}
            </ul>
            <footer className="cart-drawer__foot">
              {paymentsEnabled && (
                <Link to="/checkout" className="cart-btn cart-btn--primary" onClick={closeDrawer}>Proceed to Checkout</Link>
              )}
              <Link to="/basket" className={`cart-btn ${paymentsEnabled ? 'cart-btn--ghost' : 'cart-btn--primary'}`} onClick={closeDrawer}>View Basket</Link>
              <button type="button" className="cart-btn cart-btn--ghost" onClick={closeDrawer}>Continue Shopping</button>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}
