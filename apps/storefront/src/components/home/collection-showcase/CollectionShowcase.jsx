import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CollectionSwitcher from './CollectionSwitcher.jsx'
import FilterTabs from './FilterTabs.jsx'
import ShowcaseCarousel from './ShowcaseCarousel.jsx'
import { ArrowLongIcon } from '../../ui/icons.jsx'
import { usePrefersReduced } from '../../../hooks.js'
import './CollectionShowcase.css'

const PANEL_ID = 'showcase-panel'
const FADE_MS = 150
const noop = () => {} // stub: wire to a real wishlist store later

/**
 * Collection showcase with filter tabs and a product carousel.
 * Renders a collection switcher only when multiple collections are provided.
 */
export default function CollectionShowcase({ collections, defaultCollection = collections[0].id, onToggleWishlist = noop, onAddToBag = noop }) {
  const reduced = usePrefersReduced()
  const hasSwitcher = collections.length > 1
  const [activeId, setActiveId] = useState(defaultCollection)
  const [filterId, setFilterId] = useState('all')
  const [shown, setShown] = useState({ c: defaultCollection, f: 'all' })
  const [fade, setFade] = useState(null) // 'all' | 'row' | null
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const commit = (c, f, scope) => {
    clearTimeout(timer.current)
    if (reduced) { setShown({ c, f }); return }
    setFade(scope)
    timer.current = setTimeout(() => { setShown({ c, f }); setFade(null) }, FADE_MS)
  }
  const selectCollection = (id) => { if (id === activeId) return; setActiveId(id); setFilterId('all'); commit(id, 'all', 'all') }
  const selectFilter = (id) => { if (id === filterId) return; setFilterId(id); commit(activeId, id, 'row') }

  const col = collections.find((c) => c.id === shown.c)
  const items = shown.f === 'all' ? col.products : col.products.filter((p) => p.category === shown.f)
  const tabsActive = fade === 'all' ? shown.f : filterId // hold the underline in place while the old tab set fades out

  return (
    <section className="showcase" aria-labelledby="showcase-heading">
      <div className={`showcase__inner${hasSwitcher ? ' showcase__inner--split' : ''}`}>
        {hasSwitcher && (
          <div className="showcase__left">
            <CollectionSwitcher collections={collections} activeId={activeId} onSelect={selectCollection} panelId={PANEL_ID} />
          </div>
        )}
        <div className="showcase__right" id={PANEL_ID} role={hasSwitcher ? 'tabpanel' : undefined} aria-labelledby={hasSwitcher ? `showcase-tab-${activeId}` : undefined}>
          <div className={`showcase__fade${fade === 'all' ? ' is-fading' : ''}`}>
            <h2 id="showcase-heading" className="showcase__heading" aria-live="polite">{col.heading}</h2>
            <div className="sbar">
              <FilterTabs filters={col.filters} activeId={tabsActive} onSelect={selectFilter} collectionKey={shown.c} label="Jewelry categories" />
              <Link to={col.exploreHref} className="sbar__link">{col.exploreLabel}<ArrowLongIcon width={16} /></Link>
            </div>
          </div>
          <div className={`showcase__fade showcase__fade--row${fade ? ' is-fading' : ''}`}>
            <ShowcaseCarousel
              products={items} label="Collection products" resetKey={`${shown.c}:${shown.f}`}
              emptyMessage="No pieces in this category yet" onToggleWishlist={onToggleWishlist} onAddToBag={onAddToBag}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
