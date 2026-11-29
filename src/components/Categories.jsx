import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Reveal from './Reveal.jsx'
import Magnetic from './Magnetic.jsx'
import Odometer from './Odometer.jsx'
import Img from './Img.jsx'
import { reducedNow, useMedia } from '../hooks.js'
import { getLenis } from '../lenis.js'
import { categories } from '../products.js'

gsap.registerPlugin(ScrollTrigger)

const N = categories.length
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function ArchSlot({ index, slot, className, radius }) {
  const layers = useRef([])
  const prev = useRef(0)

  useEffect(() => {
    if (prev.current === index) return
    const next = layers.current[index]
    const old = layers.current[prev.current]
    gsap.set(layers.current, { zIndex: 0 })
    gsap.set(old, { zIndex: 1 })
    gsap.fromTo(next, { zIndex: 2, clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, delay: slot * 0.12, ease: 'power4.inOut' })
    gsap.fromTo(next.querySelector('.arch-main'), { scale: 1.35 }, { scale: 1, duration: 1.5, delay: slot * 0.12, ease: 'power3.out' })
    prev.current = index
  }, [index, slot])

  return (
    <div className={`relative overflow-hidden border border-ink/10 bg-sand ${className}`} style={{ borderRadius: radius }}>
      {categories.map((c, i) => (
        <div
          key={c.name}
          ref={(el) => (layers.current[i] = el)}
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: i === 0 ? 'inset(0%)' : 'inset(100% 0% 0% 0%)', zIndex: i === 0 ? 1 : 0 }}
        >
          <Img src={c.imgs[slot]} alt={c.name} smooth={false} className="arch-main h-full w-full object-cover" />
        </div>
      ))}
    </div>
  )
}

export default function Categories() {
  // Desktop: pinned, scroll steps through the categories. Below lg / reduced motion: click + auto-advance as before.
  const pinned = useMedia('(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
  const pinnedRef = useRef(pinned)
  pinnedRef.current = pinned

  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  const root = useRef()
  const inner = useRef()
  const st = useRef(null)
  const fills = useRef([])
  const timer = useRef()

  const setIdx = (i) => { if (activeRef.current !== i) { activeRef.current = i; setActive(i) } }

  const start = useCallback(() => {
    clearInterval(timer.current)
    if (reducedNow() || pinnedRef.current) return
    timer.current = setInterval(() => setIdx((activeRef.current + 1) % N), 4000)
  }, [])
  useEffect(() => { start(); return () => clearInterval(timer.current) }, [start, pinned])

  // pin + scroll-driven category index and progress fills
  useLayoutEffect(() => {
    if (!pinned) return
    const ctx = gsap.context(() => {
      // keep the content inside the viewport while pinned (scales down only on short screens)
      const fit = () => {
        gsap.set(inner.current, { scale: 1 })
        const h = inner.current.offsetHeight
        gsap.set(inner.current, { scale: Math.min(1, (window.innerHeight - 110) / h) })
      }
      fit()
      st.current = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom', // the section is (100vh + travel) tall and its content sticks: no JS pin
        invalidateOnRefresh: true,
        onRefreshInit: fit,
        onUpdate: (self) => {
          const p = self.progress
          setIdx(Math.min(N - 1, Math.floor(p * N)))
          fills.current.forEach((el, i) => el && gsap.set(el, { scaleX: clamp(p * N - i + 1, 0, 1) }))
        },
      })
    }, root)
    return () => { ctx.revert(); st.current = null }
  }, [pinned])

  // un-pinned: fills follow the active index
  useEffect(() => {
    if (pinned) return
    gsap.to(fills.current, { scaleX: (i) => (i <= active ? 1 : 0), duration: 0.5, ease: 'power2.out' })
  }, [active, pinned])

  const go = useCallback((i) => {
    if (pinnedRef.current && st.current) {
      // scroll to the middle of that category's slice of the pin
      const { start: s, end: e } = st.current
      const y = s + ((i + 0.5) / N) * (e - s)
      const l = getLenis()
      if (l) l.scrollTo(y, { duration: 1.4 })
      else window.scrollTo({ top: y, behavior: 'smooth' })
    } else {
      setIdx(i)
      start()
    }
  }, [start])

  // navbar links like /?c=rings#collections pick the category
  const { search } = useLocation()
  useEffect(() => {
    const i = categories.findIndex((c) => c.key === new URLSearchParams(search).get('c'))
    if (i < 0) return
    // when pinned, wait for the hash-scroll passes to settle before stepping into the category
    const t = setTimeout(() => go(i), pinnedRef.current ? 1100 : 0)
    return () => clearTimeout(t)
  }, [search, go])

  return (
    <section
      id="collections"
      ref={root}
      className="relative bg-ivory"
      style={pinned ? { height: `calc(100vh + ${Math.round(N * 0.6 * 100)}vh)` } : undefined}
    >
      <div className={pinned ? 'sticky top-0 flex h-screen items-center px-5 md:px-10 pt-20' : 'px-5 md:px-10 py-24 md:py-36'}>
      <div ref={inner} className="w-full mx-auto max-w-[1300px] grid lg:grid-cols-[1fr_1fr] gap-14 lg:gap-20 items-center">
        <div>
          <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-5">Shop by category</p>
          <Reveal className="font-display text-5xl md:text-7xl leading-[0.98]">
            Our <span className="accent text-gold">Collection</span>
          </Reveal>

          <ul className="mt-10 md:mt-14">
            {categories.map((c, i) => (
              <li key={c.name}>
                <button
                  onClick={() => go(i)}
                  className={`group flex items-center gap-4 py-2.5 text-left font-display text-3xl md:text-[2.6rem] leading-tight transition-colors duration-500 ${
                    active === i ? 'text-ink' : 'text-ink/35 hover:text-ink/70'
                  }`}
                >
                  <span className={`h-px bg-gold transition-all duration-500 ${active === i ? 'w-12 md:w-16' : 'w-0'}`} />
                  <span className={`transition-transform duration-500 ${active === i ? 'translate-x-0' : '-translate-x-2'}`}>{c.name}</span>
                </button>
              </li>
            ))}
            <li>
              <a href="#jewelry" className="flex items-center gap-3 py-2.5 mt-2 text-sm tracking-[0.2em] uppercase text-ink/70 hover:text-gold transition-colors">
                All Collection <span className="text-lg">→</span>
              </a>
            </li>
          </ul>

          <div className="mt-10 md:mt-14 flex items-end gap-6 md:gap-8">
            <div className="num leading-none">
              <Odometer value={active + 1} className="text-7xl md:text-8xl tabular-nums" />
              <span className="text-ink/35 text-2xl"> / {String(N).padStart(2, '0')}</span>
            </div>
            <div className="flex-1 max-w-[220px] flex gap-1.5 pb-3">
              {categories.map((_, i) => (
                <button key={i} onClick={() => go(i)} aria-label={`Category ${i + 1}`} className="h-6 flex-1 flex items-center">
                  <span className="block h-[3px] w-full overflow-hidden rounded-full bg-sand">
                    <span
                      ref={(el) => (fills.current[i] = el)}
                      className="block h-full w-full origin-left bg-ink"
                      style={{ transform: `scaleX(${i === 0 ? 1 : 0})` }}
                    />
                  </span>
                </button>
              ))}
            </div>
            <Magnetic><button
              onClick={() => go((active + 1) % N)}
              aria-label="Next category"
              className="grid place-items-center w-14 h-14 rounded-full bg-ink text-ivory hover:bg-gold hover:scale-105 transition-all duration-300"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button></Magnetic>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:gap-6 h-[420px] md:h-[620px]">
          <ArchSlot index={active} slot={0} radius="999px 999px 24px 24px" className="h-full" />
          <ArchSlot index={active} slot={1} radius="24px 240px 24px 240px" className="h-[88%] mt-auto" />
        </div>
      </div>
      </div>
    </section>
  )
}
