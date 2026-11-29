import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Reveal from './Reveal.jsx'
import Img from './Img.jsx'
import { reducedNow } from '../hooks.js'
import { images } from '../images.js'

gsap.registerPlugin(ScrollTrigger)

const badges = [
  { t: 'Anti-Tarnish Finish', d: 'A protective coat keeps the gold plating bright.', p: <path d="M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6Zm-3 9 2.2 2.2L15.5 10" /> },
  { t: 'Skin Friendly', d: 'Gentle on the skin, comfortable for everyday wear.', p: <path d="M12 21c-5-3.5-8-6.7-8-10.5A4.5 4.5 0 0 1 12 8a4.5 4.5 0 0 1 8 2.5C20 14.300 17 17.500 12 21Z" /> },
  { t: 'Pure Silver Idols', d: 'Hallmarked 925 / 999 silver, handcrafted by temple artisans.', p: <path d="M6 4h12l3 5-9 11L3 9Zm0 0 6 16M3 9h18" /> },
]
const stats = [
  { n: 25, s: '+', l: 'Years of craft' },
  { n: 12000, s: '+', l: 'Pieces made' },
  { n: 80, s: '', l: 'Master artisans' },
  { n: 100, s: '%', l: 'Hallmarked silver idols' },
]

export default function Craftsmanship() {
  const root = useRef()
  useLayoutEffect(() => {
    if (reducedNow()) {
      root.current.querySelectorAll('.stat-num').forEach((el) => (el.textContent = (+el.dataset.n).toLocaleString('en-IN')))
      return
    }
    const ctx = gsap.context(() => {
      gsap.fromTo('.craft-img', { yPercent: -9 }, {
        yPercent: 9, ease: 'none',
        scrollTrigger: { trigger: '.craft-frame', start: 'top bottom', end: 'bottom top', scrub: true },
      })
      gsap.utils.toArray('.stat-num').forEach((el) => {
        const end = +el.dataset.n
        const o = { v: 0 }
        gsap.to(o, {
          v: end, duration: 2.2, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-IN')),
        })
      })
      gsap.from('.badge-item', {
        y: 30, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out',
        scrollTrigger: { trigger: '.badge-list', start: 'top 85%', once: true },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section id="craft" ref={root} className="px-5 md:px-10 py-24 md:py-36 bg-cream">
      <div className="mx-auto max-w-[1300px] grid lg:grid-cols-2 gap-14 lg:gap-24 items-center">
        <div>
          <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-5">Craftsmanship</p>
          <Reveal className="font-display text-5xl md:text-7xl leading-[0.98]">
            Made by hand, <span className="accent text-gold">worn every day</span>
          </Reveal>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-ink/70">
            From the first sketch to the final polish, our gold plated jewelry gets an anti-tarnish finish for
            everyday wear, and every silver idol is handcrafted by temple artisans. Slow work, done properly.
          </p>
          <ul className="badge-list mt-10 grid gap-5">
            {badges.map((b) => (
              <li key={b.t} className="badge-item flex items-center gap-5">
                <span className="grid place-items-center w-14 h-14 shrink-0 rounded-full border border-gold text-gold">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">{b.p}</svg>
                </span>
                <div>
                  <p className="font-display text-2xl leading-tight">{b.t}</p>
                  <p className="text-sm text-ink/60">{b.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <div className="craft-frame relative aspect-[4/5] overflow-hidden border border-ink/10 bg-sand" style={{ borderRadius: '999px 999px 28px 28px' }}>
            <Img src={images.craft} alt="Handcrafted Volta gold plated jewelry" smooth={false} className="craft-img absolute left-0 top-[-10%] h-[120%] w-full object-cover" />
          </div>
          <div className="absolute -left-3 bottom-10 md:-left-14 w-[130px] h-[130px] md:w-[170px] md:h-[170px] rounded-full bg-ivory border border-gold/50 grid place-items-center shadow-xl">
            <svg viewBox="0 0 200 200" className="absolute inset-0 animate-spin-fast">
              <defs><path id="circ" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0" /></defs>
              <text fontFamily="Jost" fontSize="17" letterSpacing="4.2" fill="#141210">
                <textPath href="#circ">HANDCRAFTED ✦ WITH PASSION ✦ </textPath>
              </text>
            </svg>
            <span className="font-display text-4xl text-gold">V</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1300px] mt-20 md:mt-28 grid grid-cols-2 md:grid-cols-4 gap-y-10 border-t border-ink/15 pt-12">
        {stats.map((s) => (
          <div key={s.l} className="text-center">
            <p className="num text-6xl md:text-8xl leading-none">
              <span className="stat-num tabular-nums" data-n={s.n}>0</span><span className="accent text-gold">{s.s}</span>
            </p>
            <p className="mt-3 text-[11px] tracking-[0.25em] uppercase text-ink/55">{s.l}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
