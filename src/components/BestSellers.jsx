import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Reveal from './Reveal.jsx'
import ProductCard from './ProductCard.jsx'
import { bestSellers } from '../products.js'
import { useMedia, reducedNow } from '../hooks.js'
import { getLenis } from '../lenis.js'

gsap.registerPlugin(ScrollTrigger)

export default function BestSellers() {
  const root = useRef()
  const track = useRef()
  const bar = useRef()
  const drag = useRef({ down: false, moved: false, x0: 0, base: 0, lastX: 0, lastT: 0, v: 0 })
  // Pinned horizontal scroll on desktop; native swipe carousel on mobile / reduced motion.
  // (a fine pointer is required, so touch tablets get the native swipe carousel too)
  const pinned = useMedia('(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
  const [dist, setDist] = useState(0)
  const pinnedRef = useRef(pinned)
  pinnedRef.current = pinned

  // sticky mode: the section is (100vh + travel) tall, its content sticks to the viewport (native CSS, no JS pin),
  // and vertical scroll scrubs the track sideways. The gold line follows the same progress.
  useLayoutEffect(() => {
    if (!pinned) return
    const measure = () => setDist(Math.max(0, track.current.scrollWidth - window.innerWidth + 48))
    measure()
    window.addEventListener('resize', measure)
    const ctx = gsap.context(() => {
      gsap.to(track.current, {
        x: () => -Math.max(0, track.current.scrollWidth - window.innerWidth + 48),
        ease: 'none',
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => gsap.set(bar.current, { scaleX: self.progress }),
        },
      })
    }, root)
    return () => { window.removeEventListener('resize', measure); ctx.revert() }
  }, [pinned])
  // the section height changed: re-measure triggers
  useEffect(() => { if (pinned && dist) ScrollTrigger.refresh() }, [dist, pinned])

  // swipe mode: the line follows the native scroll position
  useEffect(() => {
    if (pinned) return
    const el = track.current
    const onScroll = () => {
      const max = el.scrollWidth - el.clientWidth
      gsap.set(bar.current, { scaleX: max > 0 ? el.scrollLeft / max : 0 })
    }
    onScroll()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [pinned])

  // cards skew with the track's horizontal velocity and settle back when it stops
  useEffect(() => {
    if (reducedNow()) return
    const cards = gsap.utils.toArray(track.current.querySelectorAll('.bs-card'))
    const setSkew = gsap.quickSetter(cards, 'skewX', 'deg')
    const pos = () => (pinnedRef.current ? Number(gsap.getProperty(track.current, 'x')) : -track.current.scrollLeft)
    let last = pos()
    let skew = 0
    const tick = (_, delta) => {
      const dt = Math.max(1, Math.min(delta, 64)) / 1000
      const p = pos()
      const v = (p - last) / dt
      last = p
      const target = Math.max(-8, Math.min(8, -v * 0.006))
      skew += (target - skew) * Math.min(1, dt * 9)
      if (Math.abs(skew) < 0.01 && Math.abs(target) < 0.01) {
        if (skew !== 0) { skew = 0; setSkew(0) }
        return
      }
      setSkew(skew)
    }
    gsap.ticker.add(tick)
    return () => { gsap.ticker.remove(tick); setSkew(0) }
  }, [pinned])

  // drag-to-scroll (mouse). Pinned: dragging moves the page scroll that drives the track.
  useEffect(() => {
    const d = drag.current
    const scrollTo = (y, opts) => {
      const l = getLenis()
      if (l) l.scrollTo(y, opts)
      else window.scrollTo({ top: y, behavior: opts?.immediate ? 'auto' : 'smooth' })
    }
    const move = (e) => {
      if (!d.down) return
      const dx = e.clientX - d.x0
      if (!d.moved && Math.abs(dx) > 5) d.moved = true
      if (!d.moved) return
      const now = performance.now()
      d.v = ((e.clientX - d.lastX) / Math.max(1, now - d.lastT)) * 1000
      d.lastX = e.clientX
      d.lastT = now
      if (pinnedRef.current) scrollTo(d.base - dx, { immediate: true })
      else track.current.scrollLeft = d.base - dx
    }
    const up = () => {
      if (!d.down) return
      d.down = false
      if (!d.moved) return
      if (pinnedRef.current) scrollTo(window.scrollY - d.v * 0.35, { duration: 1 }) // a little inertia
      else track.current.style.scrollSnapType = ''
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [])

  const onDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const d = drag.current
    d.down = true
    d.moved = false
    d.x0 = d.lastX = e.clientX
    d.lastT = performance.now()
    d.v = 0
    d.base = pinnedRef.current ? window.scrollY : track.current.scrollLeft
    if (!pinnedRef.current) track.current.style.scrollSnapType = 'none'
  }
  // keyboard: left/right scroll the carousel (native scrolling does it in swipe mode)
  const onKeyDown = (e) => {
    if (!pinnedRef.current || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
    e.preventDefault()
    const y = window.scrollY + (e.key === 'ArrowRight' ? 380 : -380)
    const l = getLenis()
    if (l) l.scrollTo(y, { duration: 0.8 })
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }
  // a drag must not open the card underneath
  const onClickCapture = (e) => {
    if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false }
  }

  return (
    <section
      id="jewelry"
      ref={root}
      className={`relative bg-ivory border-t border-ink/10 ${pinned ? '' : 'py-24'}`}
      style={pinned ? { height: `calc(100vh + ${dist}px)` } : undefined}
    >
      <div className={pinned ? 'sticky top-0 h-screen overflow-hidden' : ''}>
        <div className={`flex flex-col gap-8 md:gap-12 ${pinned ? 'h-full justify-center' : ''}`}>
          <div className="px-5 md:px-10 mx-auto w-full max-w-[1380px] flex items-end justify-between gap-6">
            <div>
              <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-5">Most loved</p>
              <Reveal className="font-display text-5xl md:text-7xl leading-[0.98]">
                Best <span className="accent text-gold">Sellers</span>
              </Reveal>
            </div>
            <p className="text-sm text-ink/55 tracking-wide">{pinned ? 'Scroll or drag →' : 'Swipe →'}</p>
          </div>
          <div
            ref={track}
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label="Best selling pieces. Use the left and right arrow keys to browse."
            onPointerDown={onDown}
            onClickCapture={onClickCapture}
            onKeyDown={onKeyDown}
            onDragStart={(e) => e.preventDefault()}
            className={
              pinned
                ? 'flex gap-7 w-max pl-[max(2.5rem,calc((100vw-1300px)/2))] pr-12 select-none'
                : 'flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar px-5 md:pl-[max(2.5rem,calc((100vw-1300px)/2))] pb-2 select-none'
            }
          >
            {bestSellers.map((p) => (
              <ProductCard key={p.id} p={p} className={`bs-card ${pinned ? 'w-[380px]' : 'w-[78vw] max-w-[340px] snap-center'}`} />
            ))}
          </div>
          {/* gold progress line: horizontal position through the track */}
          <div className="px-5 md:px-10 mx-auto w-full max-w-[1380px] -mt-2 md:-mt-4">
            <div className="h-px w-full bg-ink/10">
              <div ref={bar} className="h-full w-full origin-left bg-gold" style={{ transform: 'scaleX(0)' }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
