import { useEffect, useRef } from 'react'
import ShowcaseCard from './ShowcaseCard.jsx'
import { useCarouselScroll } from '../../ui/useCarouselScroll.js'
import { ChevronIcon } from '../../ui/icons.jsx'

/** Row (bleeds to the viewport's right edge), floating arrows and progress bar. `resetKey` change => scroll back to start. */
export default function ShowcaseCarousel({ products, label, resetKey, emptyMessage, onToggleWishlist, onAddToBag }) {
  const ref = useRef(null)
  const empty = products.length === 0
  const { canPrev, canNext, progress, visibleFraction, scrollPrev, scrollNext, stepSize } = useCarouselScroll(ref, [resetKey, products.length])

  useEffect(() => { ref.current?.scrollTo({ left: 0, behavior: 'instant' }) }, [resetKey])

  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'ArrowRight') { e.preventDefault(); ref.current.scrollBy({ left: stepSize(), behavior: 'smooth' }) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ref.current.scrollBy({ left: -stepSize(), behavior: 'smooth' }) }
  }
  const overflow = visibleFraction < 0.999

  return (
    <>
      <div className="srow">
        <div className="srow__inner">
          {empty ? (
            <p className="srow__empty">{emptyMessage}</p>
          ) : (
            <div className="srow__scroller" ref={ref} tabIndex={0} role="region" aria-label={label} onKeyDown={onKeyDown}>
              <ul className="srow__track">
                {products.map((p) => <ShowcaseCard key={p.id} product={p} onToggleWishlist={onToggleWishlist} onAddToBag={onAddToBag} />)}
              </ul>
            </div>
          )}
          {!empty && overflow && (
            <>
              <button type="button" className={`srow__arrow srow__arrow--prev${canPrev ? '' : ' is-hidden'}`} aria-label="Previous products" tabIndex={canPrev ? 0 : -1} onClick={scrollPrev}><ChevronIcon dir="left" size={16} /></button>
              <button type="button" className={`srow__arrow srow__arrow--next${canNext ? '' : ' is-hidden'}`} aria-label="Next products" tabIndex={canNext ? 0 : -1} onClick={scrollNext}><ChevronIcon size={16} /></button>
            </>
          )}
        </div>
      </div>
      <div className="sprogress" aria-hidden="true">
        <span className="sprogress__fill" style={{ transform: `translateX(${progress * (1 - visibleFraction) * 100}%) scaleX(${visibleFraction})`, opacity: empty ? 0 : 1 }} />
      </div>
    </>
  )
}
