import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { markReady } from '../ready.js'
import { getLenis } from '../lenis.js'
import { reducedNow } from '../hooks.js'
import { brandName } from '../lib/brand.js'

const BRAND = brandName().toUpperCase()

export default function Preloader() {
  const root = useRef()
  const num = useRef()
  const [done, setDone] = useState(() => reducedNow())

  useEffect(() => {
    if (done) { markReady(); return }
    const html = document.documentElement
    html.style.overflow = 'hidden'
    const raf = requestAnimationFrame(() => getLenis()?.stop())
    let cancelled = false
    let ctx
    const finish = () => { html.style.overflow = ''; getLenis()?.start(); getLenis()?.resize(); ScrollTrigger.refresh() }

    // make sure the display font is in before the letters reveal
    Promise.race([document.fonts?.load('1em Italiana') ?? Promise.resolve(), new Promise((r) => setTimeout(r, 900))]).then(() => {
      if (cancelled) return
      ctx = gsap.context(() => {
        const counter = { v: 0 }
        const tl = gsap.timeline()
        tl.from('.pl-char', { yPercent: 115, duration: 0.9, stagger: 0.07, ease: 'expo.out' }, 0.05)
          .fromTo('.pl-line', { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'expo.inOut' }, 0.2)
          .to(counter, { v: 100, duration: 1.1, ease: 'expo.inOut', onUpdate: () => { if (num.current) num.current.textContent = Math.round(counter.v) } }, 0.2)
          .to('.pl-content', { opacity: 0, y: -16, duration: 0.3, ease: 'power2.in' }, 1.35)
          .add(markReady, 1.4) // hero entrance starts as the screen splits
          .to('.pl-left', { yPercent: -100, duration: 0.85, ease: 'expo.inOut' }, 1.4)
          .to('.pl-right', { yPercent: -100, duration: 0.85, ease: 'expo.inOut' }, 1.48)
          .add(() => { finish(); setDone(true) })
      }, root)
    })

    return () => { cancelled = true; cancelAnimationFrame(raf); ctx?.revert(); finish(); markReady() }
  }, [])

  if (done) return null
  return (
    <div ref={root} className="fixed inset-0 z-[100] pointer-events-auto" aria-hidden role="presentation">
      <div className="pl-left absolute inset-y-0 left-0 w-1/2 bg-ivory will-change-transform" />
      <div className="pl-right absolute inset-y-0 right-0 w-1/2 bg-ivory will-change-transform" />
      <div className="pl-content absolute inset-0 grid place-items-center">
        <div className="flex flex-col items-center gap-8">
          <div className="flex font-display text-6xl md:text-8xl tracking-[0.18em] pl-[0.18em]">
            {BRAND.split('').map((c, i) => (
              <span key={i} className="block overflow-hidden pb-[0.1em] -mb-[0.1em]">
                <span className="pl-char block will-change-transform">{c}</span>
              </span>
            ))}
          </div>
          <div className="w-[min(320px,64vw)]">
            <div className="h-px w-full bg-ink/10">
              <div className="pl-line h-full w-full origin-left bg-gold" style={{ transform: 'scaleX(0)' }} />
            </div>
            <div className="mt-3 flex justify-between text-[11px] tracking-[0.3em] uppercase text-ink/50">
              <span>Loading</span>
              <span className="num text-base tracking-normal text-ink"><span ref={num}>0</span>%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
