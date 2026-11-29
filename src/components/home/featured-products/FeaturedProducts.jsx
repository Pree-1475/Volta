import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../../ui/ProductCard.jsx'
import { ChevronDownIcon } from '../../ui/icons.jsx'
import { usePrefersReduced } from '../../../hooks.js'
import { ROUTES } from '../../../constants/routes.js'
import './FeaturedProducts.css'

export const COLLAPSED_ROWS = 1.5 // rows visible while collapsed (first row + half of the second)
const noop = () => {}

/** Curated grid of the standard product card (same as Best Sellers). Shows 1.5 rows and expands in place. `products` come from data/home/featured-products.js. */
export default function FeaturedProducts({
  products, title = 'Featured Pieces', ctaLabel = 'EXPLORE MORE COLLECTIONS', ctaHref = ROUTES.collections,
  defaultExpanded = false, onToggleWishlist = noop, onAddToBag = noop, addToBagVisibility = 'hover',
}) {
  const reduced = usePrefersReduced()
  const gridId = useId()
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [cols, setCols] = useState(4)
  const [preload, setPreload] = useState(false)
  const root = useRef(null), clip = useRef(null), grid = useRef(null), heading = useRef(null)
  const expandedRef = useRef(defaultExpanded)
  const collapsedH = useRef(0)

  // collapsed height = row 1 + gap + 0.5 x row 2, measured from the real cards
  const measure = useCallback(() => {
    const cards = grid.current?.children
    if (!cards?.length) return 0
    const top0 = cards[0].offsetTop
    let c = 1
    while (c < cards.length && cards[c].offsetTop === top0) c++
    const second = cards[c]
    collapsedH.current = second ? second.offsetTop - top0 + second.offsetHeight * (COLLAPSED_ROWS - 1) : grid.current.offsetHeight
    setCols(c)
    return collapsedH.current
  }, [])

  const applyHeight = useCallback((instant) => {
    const el = clip.current
    if (expandedRef.current) { el.style.height = 'auto'; return }
    if (instant) el.style.transition = 'none'
    el.style.height = `${collapsedH.current}px`
    if (instant) requestAnimationFrame(() => { el.style.transition = '' })
  }, [])

  // measure before first paint so the section never flashes expanded; re-measure on any grid resize (breakpoints, fonts, images)
  useLayoutEffect(() => {
    measure(); applyHeight(true)
    const ro = new ResizeObserver(() => { measure(); applyHeight(true) })
    ro.observe(grid.current)
    return () => ro.disconnect()
  }, [measure, applyHeight, products.length])

  // cards below the first row are unreachable (inert) while collapsed
  useEffect(() => {
    Array.from(grid.current.children).forEach((li, i) => { li.inert = !expanded && i >= cols })
  }, [expanded, cols, products.length])

  // start loading the hidden cards' images before the user gets here
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setPreload(true); io.disconnect() } }, { rootMargin: '800px 0px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  const toggle = () => {
    const el = clip.current
    if (!expandedRef.current) {
      expandedRef.current = true; setExpanded(true)
      if (reduced) { el.style.transition = 'none'; el.style.height = 'auto'; requestAnimationFrame(() => { el.style.transition = '' }); return }
      el.style.height = `${grid.current.offsetHeight}px`
    } else {
      expandedRef.current = false; setExpanded(false)
      if (heading.current.getBoundingClientRect().top < 0) heading.current.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
      if (reduced) { el.style.transition = 'none'; el.style.height = `${collapsedH.current}px`; requestAnimationFrame(() => { el.style.transition = '' }); return }
      el.style.height = `${el.getBoundingClientRect().height}px` // explicit px before transitioning back
      void el.offsetHeight
      el.style.height = `${collapsedH.current}px`
    }
  }
  const onEnd = (e) => { if (e.target === e.currentTarget && e.propertyName === 'height' && expandedRef.current) clip.current.style.height = 'auto' }

  return (
    <section ref={root} className="featured" aria-labelledby="featured-title">
      <div className="featured__inner">
        <h2 ref={heading} id="featured-title" className="featured__title">{title}</h2>
        <div ref={clip} className="fclip" onTransitionEnd={onEnd}>
          <ul ref={grid} id={gridId} className="fgrid" role="list">
            {products.map((p) => (
              <ProductCard
                key={p.id} product={p} eager={preload} imageSizes="(min-width: 1024px) 17vw, (min-width: 640px) 25vw, 33vw"
                addToBagVisibility={addToBagVisibility} onToggleWishlist={onToggleWishlist} onAddToBag={onAddToBag}
              />
            ))}
          </ul>
          <div className={`fclip__fade${expanded ? ' is-hidden' : ''}`} aria-hidden="true" />
        </div>
        <div className="featured__toggle-row">
          <button
            type="button" className={`ftoggle${expanded ? ' is-open' : ''}`} aria-expanded={expanded} aria-controls={gridId}
            aria-label={expanded ? 'Show fewer products' : 'Show more products'} onClick={toggle}
            onPointerEnter={() => setPreload(true)} onFocus={() => setPreload(true)}
          >
            <ChevronDownIcon size={16} />
          </button>
        </div>
        <div className="featured__cta-row">
          <Link to={ctaHref} className="fcta">{ctaLabel}</Link>
        </div>
      </div>
    </section>
  )
}
