import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
import { reducedNow } from '../hooks.js'
import { useSharedNav } from './SharedTransition.jsx'
import Img from './Img.jsx'

export const Stars = ({ n, size = 13 }) => (
  <div className="flex gap-0.5 text-gold" aria-label={`${n} of 5 stars`}>
    {[0, 1, 2, 3, 4].map((i) => (
      <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i < n ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5">
        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z" />
      </svg>
    ))}
  </div>
)

export default function ProductCard({ p, className = '' }) {
  const tilt = useRef()
  const heartBtn = useRef()
  const heart = useRef()
  const ripple = useRef()
  const [liked, setLiked] = useState(false)
  const [added, setAdded] = useState(false)

  const move = (e) => {
    if (reducedNow() || e.pointerType === 'touch') return
    const r = tilt.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    gsap.to(tilt.current, { rotateY: x * 12, rotateX: -y * 12, duration: 0.5, ease: 'power3.out' })
  }
  const leave = () => gsap.to(tilt.current, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'power3.out' })
  const quickAdd = () => { setAdded(true); setTimeout(() => setAdded(false), 1600) }

  // heart: fills gold with a pop, a ripple ring and a small burst of sparks
  const toggleLike = () => {
    const next = !liked
    setLiked(next)
    if (!next || reducedNow()) return
    gsap.fromTo(heart.current, { scale: 0.35 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' })
    gsap.fromTo(ripple.current, { scale: 0.4, opacity: 0.9 }, { scale: 2, opacity: 0, duration: 0.65, ease: 'power2.out' })
    const dots = heartBtn.current.querySelectorAll('.hd')
    gsap.fromTo(dots,
      { x: 0, y: 0, scale: 1, opacity: 1 },
      { x: (i) => Math.cos((i / dots.length) * Math.PI * 2) * 22, y: (i) => Math.sin((i / dots.length) * Math.PI * 2) * 22, scale: 0, opacity: 0, duration: 0.6, ease: 'power2.out' })
  }
  const url = `/product/${p.id}`
  const shared = useSharedNav()
  // plain left-click on the image: expand it into the product page's main image
  const openShared = (e) => {
    if (!shared || reducedNow() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    shared.go(url, { id: p.id, src: p.images[0], radius: 20, rect: { left: r.left, top: r.top, width: r.width, height: r.height } })
  }
  const second = p.images[1]

  return (
    <div className={`[perspective:1000px] shrink-0 ${className}`}>
      <div
        ref={tilt}
        onPointerMove={move}
        onPointerLeave={leave}
        className="group rounded-[28px] bg-cream border border-ink/10 p-3 md:p-4 will-change-transform [transform-style:preserve-3d]"
      >
        <div data-cursor="view" className="relative overflow-hidden rounded-[20px] aspect-[4/5] bg-sand">
          <Link to={url} onClick={openShared} data-no-curtain aria-label={p.name} className="absolute inset-0 z-0">
            <Img src={p.images[0]} alt={p.name} draggable={false} className="h-full w-full object-cover group-hover:scale-110" />
            {/* second angle crossfades in on hover */}
            {second && (
              <img src={second} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover opacity-0 transition-[opacity,transform] duration-700 ease-out group-hover:opacity-100 group-hover:scale-110" />
            )}
          </Link>
          {p.category === 'idols' && (
            <span className="absolute top-3 left-3 rounded-full bg-ink text-ivory text-[10px] tracking-[0.2em] uppercase px-3 py-1.5 pointer-events-none">Pure Silver</span>
          )}
          <button
            ref={heartBtn}
            onClick={toggleLike}
            aria-label="Wishlist" aria-pressed={liked}
            className="absolute z-10 top-3 right-3 grid place-items-center w-10 h-10 rounded-full bg-ivory/85 backdrop-blur hover:scale-110 transition-transform"
          >
            <span ref={ripple} className="pointer-events-none absolute inset-0 rounded-full border border-gold opacity-0" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className="hd pointer-events-none absolute left-1/2 top-1/2 -ml-[2px] -mt-[2px] h-1 w-1 rounded-full bg-gold opacity-0" />
            ))}
            <svg ref={heart} width="17" height="17" viewBox="0 0 24 24" strokeWidth="1.5" strokeLinejoin="round" fill="none">
              <path
                d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
                style={{ fill: liked ? '#B8925A' : 'rgba(184,146,90,0)', stroke: liked ? '#B8925A' : '#141210', transition: 'fill .35s ease, stroke .35s ease' }}
              />
            </svg>
          </button>
          <button
            onClick={quickAdd}
            className="absolute z-10 left-1/2 bottom-3 md:bottom-4 -translate-x-1/2 md:translate-y-[200%] md:group-hover:translate-y-0 md:group-focus-within:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] rounded-full bg-ink text-ivory text-[11px] md:text-xs tracking-[0.15em] uppercase px-5 md:px-6 py-2.5 md:py-3 whitespace-nowrap hover:bg-gold"
          >
            {added ? 'Added ✓' : 'Quick Add'}
          </button>
        </div>
        <div className="pt-4 pb-1 px-1 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-lg md:text-xl leading-snug"><Link to={url}>{p.name}</Link></h3>
            <Stars n={p.rating} />
          </div>
          <p className="text-[15px] font-medium whitespace-nowrap pt-1">{inr(p.price)}</p>
        </div>
      </div>
    </div>
  )
}
