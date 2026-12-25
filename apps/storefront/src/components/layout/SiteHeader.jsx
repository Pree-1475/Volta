import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useSite } from '../../api/SiteContext.jsx'
import { useEnquiryCart } from '../../context/EnquiryCartContext.jsx'
import { BagIcon, SearchIcon } from '../ui/icons.jsx'
import './SiteHeader.css'

const Svg = ({ children, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
)
const HelpIcon = () => <Svg><path d="M9.2 9a2.9 2.9 0 1 1 4.4 2.5c-.9.5-1.6 1.1-1.6 2.2" /><path d="M12 17.5v.01" /></Svg>
const PhoneIcon = () => <Svg><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" /></Svg>
const UserIcon = () => <Svg size={18}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6" /></Svg>
const MenuIcon = ({ open }) => <Svg size={20}>{open ? <path d="M5 5l14 14M19 5 5 19" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</Svg>

/** Header: help/phone left, wordmark centre, search + account/wishlist/bag right, centred link row below. */
export default function SiteHeader() {
  const { site } = useSite()
  const { itemCount, openDrawer } = useEnquiryCart()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const rawLinks = site?.header?.links || []
  const hasTrack = rawLinks.some((l) => l.link === '/track-order')
  const links = [...rawLinks, ...(hasTrack ? [] : [{ label: 'Track Order', link: '/track-order' }])].map((l) => ({ ...l, end: l.link === '/' }))
  const wordmark = site?.header?.wordmark || 'VESENTI'
  const searchPlaceholder = site?.header?.searchPlaceholder || ''
  const { phone, whatsapp } = site?.settings?.contact || {}

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const onSearch = (e) => {
    e.preventDefault()
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`)
  }
  // hash links (e.g. /#contact) never show as the active page
  const cls = (l) => ({ isActive }) => (isActive && !l.link.includes('#') ? 'is-active' : undefined)

  return (
    <header className="site-header">
      <div className="site-header__top">
        <div className="site-header__left">
          <button type="button" className="sh-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}><MenuIcon open={open} /></button>
          {whatsapp && <a href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} className="sh-gold" aria-label="Chat on WhatsApp" rel="noopener noreferrer"><HelpIcon /></a>}
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="sh-gold" aria-label="Call us"><PhoneIcon /></a>}
        </div>
        <Link to="/" className="site-header__logo" aria-label={`${wordmark} home`}>{wordmark}</Link>
        <div className="site-header__right">
          <form className="sh-search" role="search" onSubmit={onSearch}>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder} aria-label="Search products" />
            <button type="submit" className="sh-search__btn" aria-label="Search"><SearchIcon size={15} /></button>
          </form>
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="sh-gold sh-contact-m" aria-label="Call us"><PhoneIcon /></a>}
          <button type="button" className="sh-round sh-bag" aria-label={itemCount > 0 ? `Open enquiry basket, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}` : 'Open enquiry basket'} aria-haspopup="dialog" onClick={openDrawer}>
            <BagIcon size={18} />
            {itemCount > 0 && <span className="sh-count" aria-hidden="true">{itemCount > 99 ? '99+' : itemCount}</span>}
          </button>
        </div>
      </div>
      <nav className="site-header__nav" aria-label="Primary">
        <ul>{links.map((l) => <li key={l.label}><NavLink to={l.link} end={l.end} className={cls(l)}>{l.label}</NavLink></li>)}</ul>
      </nav>
      <nav id="site-menu" className={`site-header__menu${open ? ' is-open' : ''}`} aria-label="Menu" hidden={!open}>
        <ul>{links.map((l) => <li key={l.label}><NavLink to={l.link} end={l.end} className={cls(l)}>{l.label}</NavLink></li>)}</ul>
      </nav>
    </header>
  )
}
