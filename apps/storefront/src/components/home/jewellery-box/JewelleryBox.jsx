import { useEffect, useRef, useState } from 'react'
import { useLabel } from '../../../api/SiteContext.jsx'
import { usePrefersReduced } from '../../../hooks.js'
import { brandName } from '../../../lib/brand.js'
import './JewelleryBox.css'

const smooth = (t) => t * t * (3 - 2 * t)

/** Newsletter block inside a jewellery box: the lid swings open as the section scrolls into view. */
export default function JewelleryBox({
  eyebrow = '', title = 'Be the first to open what’s new', text = 'New arrivals and silver idol collections, delivered to your inbox.',
  onSubscribe = () => {},
}) {
  const thanks = useLabel('subscribeThanks')
  const subscribe = useLabel('subscribeButton')
  const root = useRef(null)
  const reduced = usePrefersReduced()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    const el = root.current
    if (reduced) { el.style.setProperty('--open', '1'); return undefined }
    let raf = 0
    const update = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const p = Math.max(0, Math.min(1, (window.innerHeight * 0.95 - r.top) / (r.height * 0.9)))
      el.style.setProperty('--open', smooth(p).toFixed(3))
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf) }
  }, [reduced])

  const submit = (e) => { e.preventDefault(); if (!email.trim()) return; onSubscribe(email.trim()); setSent(true) }

  return (
    <section ref={root} className="jbox" aria-labelledby="jbox-title">
      <div className="jbox__box">
        <div className="jbox__interior">
          <p className="jbox__eyebrow">{eyebrow}</p>
          <h2 id="jbox-title" className="jbox__title">{title}</h2>
          <p className="jbox__text">{text}</p>
          {sent ? (
            <p className="jbox__thanks" role="status">{thanks}</p>
          ) : (
            <form className="jbox__form" onSubmit={submit}>
              <label className="sr-only" htmlFor="jbox-email">Email address</label>
              <input id="jbox-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" autoComplete="email" />
              <button type="submit" className="jbox__btn">{subscribe}</button>
            </form>
          )}
        </div>
        <div className="jbox__lid" aria-hidden="true"><span className="jbox__mark">{brandName().toUpperCase()}</span></div>
      </div>
    </section>
  )
}
