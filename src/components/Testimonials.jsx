import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Reveal from './Reveal.jsx'
import Magnetic from './Magnetic.jsx'
import { Stars } from './ProductCard.jsx'
import { reducedNow } from '../hooks.js'
import { getProduct } from '../products.js'
import { testimonials } from '../testimonials.js'

gsap.registerPlugin(ScrollTrigger)

const N = testimonials.length
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const initials = (name) => name.replace('.', '').split(' ').map((w) => w[0]).join('')

export default function Testimonials() {
  const root = useRef()
  const view = useRef()
  const track = useRef()
  const idx = useRef(0)
  const m = useRef({ step: 0, offset: 0 })
  const drag = useRef({ moved: false })
  const [active, setActive] = useState(0)

  const measure = () => {
    const card = track.current.children[0]
    const gap = parseFloat(getComputedStyle(track.current).columnGap) || 24
    m.current = { step: card.offsetWidth + gap, offset: (view.current.clientWidth - card.offsetWidth) / 2 }
  }
  const xFor = (k) => m.current.offset - k * m.current.step

  const goTo = (k, instant) => {
    k = clamp(k, 0, N - 1)
    idx.current = k
    setActive(k)
    gsap.to(track.current, { x: xFor(k), duration: instant || reducedNow() ? 0 : 0.8, ease: 'power3.out', overwrite: true })
  }

  // centre the active card (and keep it centred on resize) + scroll entrance
  useLayoutEffect(() => {
    measure()
    gsap.set(track.current, { x: xFor(idx.current) })
    const ro = new ResizeObserver(() => { measure(); gsap.set(track.current, { x: xFor(idx.current) }) })
    ro.observe(view.current)
    let ctx
    if (!reducedNow()) {
      ctx = gsap.context(() => {
        gsap.from('.t-card', {
          y: 60, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12,
          scrollTrigger: { trigger: view.current, start: 'top 85%', once: true },
        })
      }, root)
    }
    return () => { ro.disconnect(); ctx?.revert() }
  }, [])

  // drag (mouse + touch): follows the pointer, snaps to the next/previous card on release
  const onDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const d = drag.current
    d.moved = false
    const x0 = e.clientX
    const base = Number(gsap.getProperty(track.current, 'x'))
    let lastX = x0
    let lastT = performance.now()
    let v = 0
    gsap.killTweensOf(track.current)
    const move = (ev) => {
      const dx = ev.clientX - x0
      if (!d.moved && Math.abs(dx) > 5) d.moved = true
      if (!d.moved) return
      const now = performance.now()
      v = ((ev.clientX - lastX) / Math.max(1, now - lastT)) * 1000
      lastX = ev.clientX
      lastT = now
      gsap.set(track.current, { x: base + dx })
    }
    const up = (ev) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      if (!d.moved) return
      const dx = ev.clientX - x0
      const dir = dx < -60 || v < -600 ? 1 : dx > 60 || v > 600 ? -1 : 0
      goTo(idx.current + dir)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
  const onClickCapture = (e) => {
    if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false }
  }

  return (
    <section ref={root} id="stories" className="relative overflow-hidden py-24 md:py-36 bg-ivory">
      <div className="px-5 md:px-10 mx-auto max-w-[1380px] text-center mb-12 md:mb-16">
        <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-5">Real Stories</p>
        <Reveal className="font-display text-5xl md:text-7xl leading-[0.98]">
          What Our <span className="accent text-gold">Customers</span> Say
        </Reveal>
      </div>

      <div
        ref={view} onPointerDown={onDown} onClickCapture={onClickCapture} onDragStart={(e) => e.preventDefault()}
        role="region" aria-roledescription="carousel" aria-label="Customer reviews. Use the left and right arrow keys to browse." tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); goTo(idx.current + 1) } if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(idx.current - 1) } }}
        className="t-region overflow-hidden touch-pan-y select-none"
      >
        <div ref={track} className="flex gap-4 md:gap-6 w-max will-change-transform">
          {testimonials.map((t, k) => {
            const p = getProduct(t.product)
            return (
              <article key={t.name} className="t-card w-[84vw] max-w-[440px] shrink-0" aria-roledescription="slide" aria-label={`${k + 1} of ${N}`}>
                <div className={`flex h-full flex-col rounded-[28px] border border-ink/10 bg-cream p-7 md:p-9 transition-[opacity,transform] duration-700 ease-out ${k === active ? 'opacity-100 scale-100' : 'opacity-55 scale-[0.94]'}`}>
                  <span aria-hidden className="accent block h-12 text-7xl leading-[0.9] text-gold">“</span>
                  <p className="mt-1 flex-1 text-[16px] leading-relaxed text-ink/80">{t.text}</p>
                  <div className="mt-7 flex items-center gap-4 border-t border-ink/10 pt-6">
                    <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/60 bg-gradient-to-br from-gold to-sand font-display text-lg text-ivory">{initials(t.name)}</span>
                    <div className="min-w-0">
                      <p className="font-display text-xl leading-tight">{t.name}</p>
                      <p className="text-xs tracking-wide text-ink/50">{t.city}</p>
                    </div>
                    <div className="ml-auto"><Stars n={5} /></div>
                  </div>
                  <Link
                    to={`/product/${p.id}`}
                    draggable={false}
                    className="mt-5 self-start rounded-full border border-gold/50 px-3.5 py-1.5 text-[10px] tracking-[0.2em] uppercase text-ink/70 transition-colors hover:bg-gold hover:text-ivory"
                  >
                    {p.category === 'idols' ? p.baseName : p.name}
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </div>

      <div className="mt-10 flex items-center justify-center gap-5" role="group" aria-label="Testimonial controls">
        <Magnetic><button onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous review" className="grid h-14 w-14 place-items-center rounded-full border border-ink/25 transition-colors hover:bg-ink hover:text-ivory disabled:opacity-30 disabled:pointer-events-none">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        </button></Magnetic>
        <div className="flex items-center">
          {testimonials.map((t, k) => (
            <button key={t.name} onClick={() => goTo(k)} aria-label={`Review ${k + 1}`} aria-current={k === active} className="flex h-8 w-6 items-center justify-center">
              <span className={`block h-2 rounded-full transition-all duration-500 ${k === active ? 'w-6 bg-gold' : 'w-2 bg-ink/20'}`} />
            </button>
          ))}
        </div>
        <Magnetic><button onClick={() => goTo(active + 1)} disabled={active === N - 1} aria-label="Next review" className="grid h-14 w-14 place-items-center rounded-full bg-ink text-ivory transition-colors hover:bg-gold disabled:opacity-30 disabled:pointer-events-none">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button></Magnetic>
      </div>
    </section>
  )
}
