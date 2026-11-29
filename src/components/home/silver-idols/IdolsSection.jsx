import { useRef } from 'react'
import { Link } from 'react-router-dom'
import FeaturedIdol from './FeaturedIdol.jsx'
import ArchCard from './ArchCard.jsx'
import ScrollProgress from './ScrollProgress.jsx'
import { useCarouselScroll } from '../../ui/useCarouselScroll.js'
import './SilverIdols.css'

/** Featured spotlight + 4 arch cards (grid on desktop, swipe row with progress track on mobile). */
export default function IdolsSection({ featured, idols, allHref, contactShadow = false, imageFit = 'contain', title = 'Silver God Idols', moreLabel = 'EXPLORE MORE' }) {
  const ref = useRef(null)
  const { progress, visibleFraction } = useCarouselScroll(ref)
  return (
    <section className="idols" aria-labelledby="idols-title">
      <div className="idols__inner">
        <h2 id="idols-title" className="idols__title">{title}</h2>
        <FeaturedIdol idol={featured} />
        <div className="idols__more">
          <Link to={allHref} className="idols__all">{moreLabel} <svg width="14" height="10" viewBox="0 0 14 10" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M0 5h12M8 1l4 4-4 4" /></svg></Link>
        </div>
        <div className="idols__row" role="region" aria-label="Silver God idols">
          <div className="idols__scroller" ref={ref}>
            <ul className="idols__list" role="list">
              {idols.map((i) => <ArchCard key={i.id} idol={i} contactShadow={contactShadow} fit={imageFit} />)}
            </ul>
          </div>
        </div>
        <div className="idols__mobile-only">
          <ScrollProgress progress={progress} visibleFraction={visibleFraction} />
        </div>
      </div>
    </section>
  )
}
