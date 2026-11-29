import { memo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../../../lib/formatPrice.js'

const SIZES = '(min-width: 768px) 20vw, 42vw'
const ZoomIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2M11 8.5v5M8.5 11h5" /></svg>
)

/**
 * Arch-shaped product card. The link wraps the arch and the text; the touch-only detail toggle is a sibling.
 * Hover / focus (pointer devices) cross-fades the studio shot to the close-up; touch devices use the toggle.
 */
function ArchCard({ idol, contactShadow = false, fit = 'contain' }) {
  const { name, href, price, spec, studioImage, closeUpImage } = idol
  const [detail, setDetail] = useState(false)
  const warmed = useRef(false)
  const warm = () => {
    if (warmed.current || !closeUpImage) return
    warmed.current = true
    const i = new Image(); i.src = closeUpImage.src // preload on intent so the first fade does not flash
  }
  return (
    <li className={`arch${detail ? ' is-detail' : ''}`} onPointerEnter={warm} onFocus={warm}>
      <Link to={href} className="arch__link">
        <div className={`arch__frame${contactShadow ? ' arch__frame--shadow' : ''}`}>
          <img className={`arch__studio arch__studio--${fit}`} src={studioImage.src} srcSet={studioImage.srcSet} sizes={SIZES} alt={studioImage.alt} width={studioImage.width || 900} height={studioImage.height || 1080} loading="lazy" decoding="async" draggable="false" />
          {closeUpImage && <img className="arch__closeup" src={closeUpImage.src} srcSet={closeUpImage.srcSet} sizes={SIZES} alt="" aria-hidden="true" width={closeUpImage.width || 900} height={closeUpImage.height || 1080} loading="lazy" decoding="async" draggable="false" />}
        </div>
        <span className="arch__name">{name}</span>
        <span className="arch__price">{formatPrice(price)}</span>
        {spec && <span className="arch__spec">{spec}</span>}
      </Link>
      {closeUpImage && (
        <button
          type="button" className="arch__toggle" aria-pressed={detail}
          aria-label={detail ? `Show front view of ${name}` : `Show close-up of ${name}`}
          onClick={() => { warm(); setDetail((d) => !d) }}
        ><ZoomIcon /></button>
      )}
    </li>
  )
}
export default memo(ArchCard)
