import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import DockSheet from './DockSheet.jsx'
import { ROUTES } from '../../constants/routes.js'
import { categories } from '../../data/home/categories.js'
import { SearchIcon, HeartIcon, BagIcon } from '../ui/icons.jsx'
import './MobileDock.css'

const Svg = ({ children }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
)
const HomeIcon = () => <Svg><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" /></Svg>
const ShopIcon = () => <Svg><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></Svg>

/** Mobile-only floating bottom bar (below 900px). Counts show a dot only when real counts are passed in. */
export default function MobileDock({ wishlistCount = 0, bagCount = 0 }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [sheet, setSheet] = useState(null) // 'shop' | 'search' | null
  const [shown, setShown] = useState(false)
  const [q, setQ] = useState('')
  const close = useCallback(() => setSheet(null), [])

  useEffect(() => { setSheet(null) }, [pathname])

  // hidden on first load; appears once the visitor scrolls, then stays for the rest of the visit
  useEffect(() => {
    if (shown) return undefined
    const check = () => { if (window.scrollY > 40) setShown(true) }
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [shown])

  const onSearch = (e) => { e.preventDefault(); if (q.trim()) { navigate(`${ROUTES.search}?q=${encodeURIComponent(q.trim())}`); setQ('') } }
  const cls = ({ isActive }) => `dock__item${isActive ? ' is-active' : ''}`

  return (
    <>
      <nav className={`dock${shown ? '' : ' is-hidden'}`} aria-label="Quick navigation">
        <NavLink to="/" end className={cls}><HomeIcon /><span>Home</span></NavLink>
        <button type="button" className={`dock__item${sheet === 'shop' ? ' is-active' : ''}`} aria-haspopup="dialog" aria-expanded={sheet === 'shop'} onClick={() => setSheet('shop')}><ShopIcon /><span>Shop</span></button>
        <button type="button" className="dock__search" aria-label="Search" aria-haspopup="dialog" aria-expanded={sheet === 'search'} onClick={() => setSheet('search')}><SearchIcon size={22} /></button>
        <NavLink to={ROUTES.wishlist} className={cls} aria-label={wishlistCount ? `Wishlist, ${wishlistCount} items` : 'Wishlist'}>
          <span className="dock__icon"><HeartIcon size={22} strokeWidth={1.5} />{wishlistCount > 0 && <i className="dock__dot" aria-hidden="true" />}</span><span>Wishlist</span>
        </NavLink>
        <NavLink to={ROUTES.bag} className={cls} aria-label={bagCount ? `Bag, ${bagCount} items` : 'Bag'}>
          <span className="dock__icon"><BagIcon size={22} />{bagCount > 0 && <i className="dock__dot" aria-hidden="true" />}</span><span>Bag</span>
        </NavLink>
      </nav>

      <DockSheet open={sheet === 'shop'} title="Shop" onClose={close}>
        <ul className="dock-cats" role="list">
          {categories.map((c) => (
            <li key={c.slug}><Link to={c.href}><span className="dock-cats__img"><img src={c.image.src} alt="" width="300" height="400" loading="lazy" decoding="async" /></span><span>{c.label}</span></Link></li>
          ))}
        </ul>
        <Link to={ROUTES.collections} className="dock-sheet__all">View all collections</Link>
      </DockSheet>

      <DockSheet open={sheet === 'search'} title="Search" onClose={close}>
        <form className="dock-search" role="search" onSubmit={onSearch}>
          <label className="sr-only" htmlFor="dock-q">Search products</label>
          <input id="dock-q" data-autofocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search rings, necklaces, idols" enterKeyHint="search" />
          <button type="submit" aria-label="Search"><SearchIcon size={18} /></button>
        </form>
        <ul className="dock-chips" role="list">
          {categories.map((c) => <li key={c.slug}><Link to={c.href}>{c.label}</Link></li>)}
        </ul>
      </DockSheet>
    </>
  )
}
