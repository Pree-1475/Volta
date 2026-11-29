import { useRef, useState, useLayoutEffect, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getLenis } from '../lenis.js'

const links = [
  { t: 'Home', to: '/' },
  { t: 'Rings', to: '/?c=rings#collections' },
  { t: 'Bracelets', to: '/?c=bracelets#collections' },
  { t: 'Necklaces', to: '/?c=necklaces#collections' },
  { t: 'Silver Idols', to: '/#sacred-idols' },
  { t: 'Contact', to: '/#contact' },
]

const Icon = ({ d, label, className = '' }) => (
  <button
    aria-label={label}
    className={`grid place-items-center w-10 h-10 rounded-full border border-ink/10 bg-ivory/60 hover:bg-ink hover:text-ivory transition-colors duration-300 ${className}`}
  >
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {d}
    </svg>
  </button>
)

export default function Navbar() {
  const { pathname } = useLocation()
  const onHome = pathname === '/'
  const [active, setActive] = useState(0)
  const [hover, setHover] = useState(null)
  const [pill, setPill] = useState({ left: 0, width: 0 })
  const [open, setOpen] = useState(false)
  const refs = useRef([])
  const toggle = useRef()
  const firstLink = useRef()
  // the floating bar sits just below the announcement bar (home page) and moves to the top once that bar scrolls away
  const headerRef = useRef(null)
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    const place = () => {
      const bar = document.querySelector('.announce')
      const off = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0
      if (headerRef.current) headerRef.current.style.top = `${off}px`
    }
    place()
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const d = y - last
      if (y < 80) setHidden(false)
      else if (d > 6) setHidden(true)
      else if (d < -6) setHidden(false)
      if (Math.abs(d) > 6 || y < 80) last = y
      place()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', place)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', place) }
  }, [pathname])

  const current = hover ?? (onHome ? active : null)
  useLayoutEffect(() => {
    const el = refs.current[current]
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth })
  }, [current])

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    window.addEventListener('keydown', onKey)
    // the overlay is still `visibility: hidden` for an instant: retry until focus actually lands
    let tries = 0
    const t = setInterval(() => {
      firstLink.current?.focus()
      if (document.activeElement === firstLink.current || ++tries > 12) clearInterval(t)
    }, 60)
    return () => { window.removeEventListener('keydown', onKey); clearInterval(t) }
  }, [open])
  useEffect(() => {
    const l = getLenis()
    if (open) { l?.stop(); document.body.style.overflow = 'hidden' }
    else { l?.start(); document.body.style.overflow = '' }
    return () => { l?.start(); document.body.style.overflow = '' }
  }, [open])

  return (
    <header ref={headerRef} className="fixed top-0 inset-x-0 z-50 px-3 md:px-8 pt-3 md:pt-4">
      <nav className={`relative z-50 transition-transform duration-500 ease-[cubic-bezier(.7,0,.2,1)] ${hidden && !open ? '-translate-y-[140%]' : 'translate-y-0'} mx-auto max-w-[1400px] flex items-center justify-between gap-3 rounded-full border border-ink/10 bg-ivory/80 backdrop-blur-xl px-3 md:px-6 py-2 md:py-2.5 shadow-[0_8px_30px_-12px_rgba(20,18,16,0.15)]`}>
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="grid place-items-center w-8 h-8 rounded-full border border-gold text-gold font-display text-lg">V</span>
          <span className="font-display text-xl md:text-2xl tracking-[0.2em]">VOLTA</span>
        </Link>

        <ul className="hidden lg:flex relative items-center rounded-full bg-cream/80 border border-ink/5 p-1" onMouseLeave={() => setHover(null)}>
          <span
            className={`absolute top-1 bottom-1 rounded-full bg-ink transition-all duration-500 ease-[cubic-bezier(.7,0,.2,1)] ${current === null ? 'opacity-0' : 'opacity-100'}`}
            style={{ left: pill.left, width: pill.width }}
          />
          {links.map((l, i) => (
            <li key={l.t}>
              <Link
                ref={(el) => (refs.current[i] = el)}
                to={l.to}
                onMouseEnter={() => setHover(i)}
                onClick={() => setActive(i)}
                className={`relative z-10 block px-5 py-2 text-[13px] tracking-wide rounded-full transition-colors duration-300 ${current === i ? 'text-ivory' : 'text-ink/70 hover:text-ink'}`}
              >
                {l.t}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5 md:gap-2">
          <Icon className="hidden sm:grid" label="Search" d={<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>} />
          <Icon label="Wishlist" d={<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />} />
          <Icon label="Cart" d={<><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>} />
          <button
            ref={toggle}
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu"
            className="lg:hidden grid place-items-center w-10 h-10 rounded-full bg-ink text-ivory"
          >
            <span className="relative block w-4 h-3">
              <span className={`absolute left-0 h-px w-4 bg-current transition-all duration-300 ${open ? 'top-1/2 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 top-1/2 h-px w-4 bg-current transition-opacity duration-200 ${open ? 'opacity-0' : ''}`} />
              <span className={`absolute left-0 h-px w-4 bg-current transition-all duration-300 ${open ? 'top-1/2 -rotate-45' : 'bottom-0'}`} />
            </span>
          </button>
        </div>
      </nav>

      {/* mobile menu */}
      <div
        id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu"
        className={`lg:hidden fixed inset-0 z-40 bg-ivory flex flex-col justify-center px-8 transition-all duration-500 ${open ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
        aria-hidden={!open}
      >
        <ul className="grid gap-2">
          {links.map((l, i) => (
            <li key={l.t} className="overflow-hidden">
              <Link
                ref={i === 0 ? firstLink : undefined}
                to={l.to}
                onClick={() => { setActive(i); setOpen(false) }}
                tabIndex={open ? 0 : -1}
                className={`block font-display text-5xl py-1 transition-transform duration-700 ${open ? 'translate-y-0' : 'translate-y-full'}`}
                style={{ transitionDelay: open ? `${120 + i * 60}ms` : '0ms' }}
              >
                {l.t}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-10 text-[11px] tracking-[0.3em] uppercase text-gold">18K Gold Plated · Pure Silver</p>
      </div>
    </header>
  )
}
