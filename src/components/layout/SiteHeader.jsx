import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ROUTES } from '../../constants/routes.js'
import { SearchIcon, HeartIcon, BagIcon } from '../ui/icons.jsx'
import './SiteHeader.css'

// Nav links are placeholders until those pages exist.
const links = [
  { label: 'Home', href: '/', end: true },
  { label: 'About Us', href: ROUTES.about },
  { label: 'Shop', href: ROUTES.collections },
  { label: 'Men', href: ROUTES.collection('men') },
  { label: 'Women', href: ROUTES.collection('women') },
  { label: 'Silver Idols', href: ROUTES.collection('silver-god-idols') },
  { label: 'Our Latest Collection', href: ROUTES.collection('new-arrivals') },
  { label: 'Blogs', href: ROUTES.blogs },
  { label: 'Contact Us', href: ROUTES.contact },
]

const Svg = ({ children, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
)
const HelpIcon = () => <Svg><path d="M9.2 9a2.9 2.9 0 1 1 4.4 2.5c-.9.5-1.6 1.1-1.6 2.2" /><path d="M12 17.5v.01" /></Svg>
const PhoneIcon = () => <Svg><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" /></Svg>
const UserIcon = () => <Svg size={18}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6" /></Svg>
const MenuIcon = ({ open }) => <Svg size={20}>{open ? <path d="M5 5l14 14M19 5 5 19" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</Svg>

/** Header: help/phone left, wordmark centre, search + account/wishlist/bag right, centred link row below. */
export default function SiteHeader({ wishlistCount = 0, bagCount = 0 }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const onSearch = (e) => {
    e.preventDefault()
    if (q.trim()) navigate(`${ROUTES.search}?q=${encodeURIComponent(q.trim())}`)
  }
  // hash links (e.g. /#contact) never show as the active page
  const cls = (l) => ({ isActive }) => (isActive && !l.href.includes('#') ? 'is-active' : undefined)

  return (
    <header className="site-header">
      <div className="site-header__top">
        <div className="site-header__left">
          <button type="button" className="sh-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}><MenuIcon open={open} /></button>
          <Link to={ROUTES.help} className="sh-gold" aria-label="Help"><HelpIcon /></Link>
          <Link to={ROUTES.contact} className="sh-gold" aria-label="Contact us"><PhoneIcon /></Link>
        </div>
        <Link to="/" className="site-header__logo" aria-label="Volta home">VOLTA</Link>
        <div className="site-header__right">
          <form className="sh-search" role="search" onSubmit={onSearch}>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ....." aria-label="Search products" />
            <button type="submit" className="sh-search__btn" aria-label="Search"><SearchIcon size={15} /></button>
          </form>
          <Link to={ROUTES.contact} className="sh-gold sh-contact-m" aria-label="Contact us"><PhoneIcon /></Link>
          <Link to="/account" className="sh-round" aria-label="Account"><UserIcon /></Link>
          <Link to={ROUTES.wishlist} className="sh-round" aria-label={wishlistCount ? `Wishlist, ${wishlistCount} items` : 'Wishlist'}>
            <HeartIcon size={17} strokeWidth={1.5} />{wishlistCount > 0 && <span className="sh-badge" aria-hidden="true" />}
          </Link>
          <Link to={ROUTES.bag} className="sh-round" aria-label={bagCount ? `Bag, ${bagCount} items` : 'Bag'}>
            <BagIcon size={18} />{bagCount > 0 && <span className="sh-badge" aria-hidden="true" />}
          </Link>
        </div>
      </div>
      <nav className="site-header__nav" aria-label="Primary">
        <ul>{links.map((l) => <li key={l.label}><NavLink to={l.href} end={l.end} className={cls(l)}>{l.label}</NavLink></li>)}</ul>
      </nav>
      <nav id="site-menu" className={`site-header__menu${open ? ' is-open' : ''}`} aria-label="Menu" hidden={!open}>
        <ul>{links.map((l) => <li key={l.label}><NavLink to={l.href} end={l.end} className={cls(l)}>{l.label}</NavLink></li>)}</ul>
      </nav>
    </header>
  )
}
