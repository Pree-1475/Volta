import { useRef } from 'react'
import { useCarouselScroll } from './useCarouselScroll.js'
import { ChevronIcon } from './icons.jsx'

/**
 * Generic horizontal snap carousel: bleeding track, progress bar and prev/next arrows.
 * `children` are <li> items. Scroll state lives here, so children are not re-rendered while scrolling.
 */
export default function ProductCarousel({ label = 'Carousel', children }) {
  const ref = useRef(null)
  const { canPrev, canNext, progress, visibleFraction, scrollPrev, scrollNext, stepSize } = useCarouselScroll(ref)
  const hasOverflow = visibleFraction < 0.999

  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return // only when the track itself has focus
    if (e.key === 'ArrowRight') { e.preventDefault(); ref.current.scrollBy({ left: stepSize(), behavior: 'smooth' }) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ref.current.scrollBy({ left: -stepSize(), behavior: 'smooth' }) }
  }

  return (
    <div className="carousel" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="carousel__scroller" ref={ref} tabIndex={0} role="group" aria-label={`${label} list, use arrow keys to scroll`} onKeyDown={onKeyDown}>
        <ul className="carousel__track">{children}</ul>
      </div>
      <div className="carousel__controls">
        <div className="carousel__progress" aria-hidden="true">
          <span
            className="carousel__fill"
            style={{ transform: `translateX(${progress * (1 - visibleFraction) * 100}%) scaleX(${visibleFraction})` }}
          />
        </div>
        <div className="carousel__arrows">
          <button type="button" className="carousel__arrow" aria-label="Previous products" disabled={!hasOverflow || !canPrev} onClick={scrollPrev}><ChevronIcon dir="left" /></button>
          <button type="button" className="carousel__arrow" aria-label="Next products" disabled={!hasOverflow || !canNext} onClick={scrollNext}><ChevronIcon /></button>
        </div>
      </div>
    </div>
  )
}
