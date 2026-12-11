import { lazy, Suspense, useState } from 'react'
import ErrorBoundary from '../../components/ErrorBoundary.jsx'

const ProductModel = lazy(() => import('../../components/ProductModel.jsx'))
const CLS_THUMB = 'shrink-0 w-[68px] h-[84px] md:w-[84px] md:h-[104px] overflow-hidden rounded-2xl border-2 transition-colors'

/** Slow 3D turn of an idol photo (idols have no 3D model). */
function IdolTurn({ image, name, still }) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden bg-gradient-to-b from-cream via-ivory to-sand/80 [perspective:1100px]">
      <div className="pointer-events-none absolute inset-x-[18%] bottom-[7%] h-[6%] rounded-full bg-ink/20 blur-xl" />
      <div className={`${still ? '' : 'animate-idol-turn'} relative aspect-[3/4] h-[80%] [transform-style:preserve-3d]`}>
        <div className="absolute inset-0 overflow-hidden border border-gold/60 bg-sand shadow-[0_40px_70px_-25px_rgba(120,80,20,0.5)]" style={{ borderRadius: '999px 999px 24px 24px' }}>
          <img src={image.src} srcSet={image.srcSet} alt={`${name}, slowly turning`} draggable={false} className="h-full w-full object-cover" />
        </div>
      </div>
    </div>
  )
}

/**
 * Photo gallery with hover zoom and an optional 360° slot: an interactive 3D model for jewellery categories
 * that have one, or a slow turn of the photo for silver idols. `mode3d` is 'model' | 'turn' | null.
 */
export default function Gallery({ images, name, mode3d, category, color, badge, mobile, reduced }) {
  const [active, setActive] = useState(0)
  const [seen3d, setSeen3d] = useState(false)
  const [zoom, setZoom] = useState({ on: false, x: 50, y: 50 })
  const slot3d = images.length
  const on3d = !!mode3d && active === slot3d

  const onMove = (e) => {
    if (on3d) return
    const r = e.currentTarget.getBoundingClientRect()
    setZoom({ on: true, x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
  }

  return (
    <div className="flex flex-col-reverse md:flex-row gap-3 md:gap-4">
      <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-visible no-scrollbar">
        {images.map((img, i) => (
          <button key={img.src} onClick={() => setActive(i)} aria-label={`View image ${i + 1}`} className={`${CLS_THUMB} ${active === i ? 'border-gold' : 'border-transparent opacity-70 hover:opacity-100'}`}>
            <img src={img.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          </button>
        ))}
        {mode3d && (
          <button
            onClick={() => { setActive(slot3d); setSeen3d(true) }}
            aria-label={mobile ? 'Close-up preview' : '360 degree view'}
            className={`grid ${CLS_THUMB} place-items-center bg-cream ${on3d ? 'border-gold' : 'border-transparent opacity-80 hover:opacity-100'}`}
          >
            <span className="flex flex-col items-center gap-1.5 text-gold">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9Z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></svg>
              <span className="text-[11px] tracking-[0.12em] text-ink">{mobile ? 'Preview' : '360°'}</span>
            </span>
          </button>
        )}
      </div>

      <div
        data-cursor={on3d ? undefined : 'view'}
        style={{ borderRadius: 28 }}
        className="relative flex-1 aspect-[4/5] overflow-hidden border border-ink/10 bg-sand md:cursor-zoom-in"
        onMouseMove={onMove}
        onMouseLeave={() => setZoom((z) => ({ ...z, on: false }))}
      >
        {images.map((img, i) => (
          <img
            key={img.src} src={img.src} srcSet={img.srcSet} sizes="(min-width: 1024px) 50vw, 100vw" alt={i === 0 ? img.alt || name : ''}
            loading={i === 0 ? 'eager' : 'lazy'} decoding="async"
            className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out ${active === i ? 'opacity-100' : 'opacity-0'}`}
            style={{ transform: active === i && zoom.on ? 'scale(1.9)' : 'scale(1)', transformOrigin: `${zoom.x}% ${zoom.y}%` }}
          />
        ))}

        {mode3d && (
          <div className={`absolute inset-0 transition-opacity duration-700 ${on3d ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden={!on3d}>
            {mode3d === 'turn' ? (
              <IdolTurn image={images[0]} name={name} still={mobile || reduced} />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-cream via-ivory to-sand/70">
                {mobile && images[1 % images.length] && <img src={images[1 % images.length].src} alt={`${name}, close-up`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
                {seen3d && !mobile && <ErrorBoundary label="3D model"><Suspense fallback={null}><ProductModel category={category} color={color} active={on3d} reduced={reduced} /></Suspense></ErrorBoundary>}
              </div>
            )}
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-ivory/90 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] backdrop-blur">
              <span className="h-2 w-2 rounded-full transition-colors duration-500" style={{ background: mode3d === 'turn' ? '#E6D8C3' : color }} />
              <span className="text-ink/70">{badge}{mobile ? '' : mode3d === 'turn' ? ' · 360°' : ' · 3D'}</span>
            </div>
            {!mobile && <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-[11px] tracking-[0.2em] uppercase text-ink/45">{mode3d === 'turn' ? 'Slowly turning' : 'Drag to rotate'}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
