import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { images } from '../images.js'
import { reducedNow } from '../hooks.js'
import { onReady } from '../ready.js'
import { whenOpen } from '../transition.js'

// The design is drawn on a 1024x768 stage. `--u` is one design pixel; it scales with the
// viewport (limited by width or height) so the layout keeps its proportions on larger screens.
// Content is anchored to the viewport edges. Below `lg` the pieces stack.
const STAGE = { '--u': 'min(calc(100vw / 1024), calc(100svh / 768))' }

const Letters = ({ text, className = '' }) => (
  <span className={`block overflow-hidden pb-[0.2em] -mb-[0.2em] ${className}`}>
    {text.split('').map((c, i) => (
      <span key={i} className="char inline-block will-change-transform">{c}</span>
    ))}
  </span>
)

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }
const SOCIALS = [
  { label: 'Facebook', d: <path fill="currentColor" d="M13.5 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.600-1.500h1.700V3.400c-.3 0-1.300-.1-2.400-.1-2.400 0-4 1.400-4 4.100v2.400H7.500V13h2.900v8z" /> },
  { label: 'Instagram', d: <><rect x="4" y="4" width="16" height="16" rx="4.5" {...stroke} /><circle cx="12" cy="12" r="3.6" {...stroke} /><circle cx="16.8" cy="7.2" r="0.9" fill="currentColor" /></> },
  { label: 'X', d: <path fill="currentColor" d="M17.750 3h2.900l-6.300 7.200L21.800 21h-5.800l-4.500-6-5.200 6H3.400l6.700-7.700L2.900 3h5.900l4.100 5.400zm-1 16.300h1.600L7.500 4.600H5.800z" /> },
  { label: 'Vimeo', d: <path fill="currentColor" d="M21.500 7.300c-.1 1.900-1.400 4.400-4 7.700-2.700 3.500-5 5.200-6.800 5.200-1.200 0-2.100-1-2.900-3.100L6.100 12c-.6-2.100-1.200-3.100-1.900-3.100-.1 0-.7.300-1.600 1L1.700 8.700c1-.8 2-1.700 3-2.600 1.400-1.200 2.400-1.800 3.100-1.900 1.600-.2 2.600 1 3 3.300.4 2.500.7 4.100.8 4.700.5 2.100 1 3.200 1.500 3.200.4 0 1.100-.7 2-2 .9-1.300 1.400-2.300 1.500-3 .1-1.200-.3-1.700-1.500-1.700-.5 0-1.100.1-1.600.4 1-3.300 3-4.900 5.900-4.800 2.100.1 3.100 1.400 3 4.100z" /> },
]

// in-frame nav (replaces the global navbar over the hero on desktop)
const NAV = [
  { t: 'Home', to: '/#home' },
  { t: 'Shop', to: '/#jewelry' },
  { t: 'Idols', to: '/#sacred-idols' },
  { t: 'Contact', to: '/#contact' },
]

const glass = 'bg-[rgba(25,20,18,0.75)] backdrop-blur-[8px]'

export default function Hero() {
  const root = useRef()
  const headline = useRef()

  useLayoutEffect(() => {
    if (reducedNow()) return
    let offReady = () => {}
    let offOpen = () => {}
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' }, delay: 0.15, paused: true })
      offReady = onReady(() => { offOpen = whenOpen(() => tl.play()) }) // wait for the preloader, then the route curtain
      tl.from('.char', { yPercent: 115, rotate: 6, opacity: 0, duration: 1.2, stagger: 0.045 })
        .from('.hero-fade', { y: 24, opacity: 0, duration: 0.9, stagger: 0.1 }, '-=0.8')
        .from('.hero-card', { y: 60, opacity: 0, rotateX: -15, duration: 1, stagger: 0.12 }, '-=0.9')

      // scroll: headline parallax up
      gsap.to(headline.current, {
        yPercent: -20,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
    }, root)
    return () => { offReady(); offOpen(); ctx.revert() }
  }, [])

  return (
    <section id="home" ref={root} style={STAGE} className="relative isolate overflow-hidden bg-[#3a2e27] text-white lg:h-[100svh] lg:min-h-[480px]">
      {/* full-bleed photo + dark overlay */}
      <img src={images.heroBg} alt="Volta gold plated temple necklace" decoding="async" fetchpriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-[rgba(30,22,18,0.25)]" />

      {/* full-size layer on desktop; a plain stacked column on small screens */}
      <div className="relative px-3 pb-8 pt-24 lg:absolute lg:inset-0 lg:p-0">

        <div className="relative z-10 flex flex-col gap-8 px-5 pb-4 pt-6 lg:contents">
          {/* top bar: logo / nav pill / socials (desktop; mobile uses the global navbar) */}
          <Link to="/" className="hero-fade hidden font-display leading-none lg:absolute lg:left-[calc(44*var(--u))] lg:top-[calc(36*var(--u))] lg:block lg:text-[length:calc(23*var(--u))] lg:tracking-[0.01em]">
            volta
          </Link>
          <nav aria-label="Hero" className="hero-fade hidden font-hero lg:absolute lg:left-1/2 lg:-translate-x-1/2 lg:top-[calc(34*var(--u))] lg:flex lg:h-[calc(32*var(--u))] lg:items-center lg:rounded-full lg:bg-white lg:p-[calc(4*var(--u))]">
            {NAV.map((l, i) => (
              <Link
                key={l.t} to={l.to}
                aria-current={i === 0 ? 'page' : undefined}
                className={`grid h-full place-items-center rounded-full lg:text-[length:calc(10.5*var(--u))] ${i === 0 ? 'w-[calc(68*var(--u))] bg-coal text-white' : 'px-[calc(21.5*var(--u))] text-[#1a1a1a]'}`}
              >
                {l.t}
              </Link>
            ))}
          </nav>
          <div className="hero-fade hidden lg:absolute lg:right-[calc(44*var(--u))] lg:top-[calc(35*var(--u))] lg:flex lg:gap-[calc(4*var(--u))]">
            {SOCIALS.map((s) => (
              <a key={s.label} href="#" aria-label={s.label} onClick={(e) => e.preventDefault()} className="grid place-items-center rounded-[calc(6*var(--u))] bg-coal text-white lg:h-[calc(25*var(--u))] lg:w-[calc(25*var(--u))]">
                <svg viewBox="0 0 24 24" className="h-[calc(13*var(--u))] w-[calc(13*var(--u))]" aria-hidden>{s.d}</svg>
              </a>
            ))}
          </div>

          {/* headline */}
          <div ref={headline} className="lg:absolute lg:left-[calc(44*var(--u))] lg:top-[calc(210*var(--u))]">
            <h1 className="font-display text-[22vw] leading-[0.92] tracking-[-0.02em] sm:text-[18vw] lg:text-[length:calc(112*var(--u))]">
              <Letters text="timeless" />
              <Letters text="jewelry" className="lg:pl-[calc(28*var(--u))] pl-[8vw]" />
            </h1>
          </div>

          {/* bottom-left copy */}
          <div className="hero-fade max-w-[250px] font-hero lg:absolute lg:left-[calc(44*var(--u))] lg:bottom-[calc(44*var(--u))] lg:w-[calc(250*var(--u))] lg:max-w-none">
            <p className="font-semibold lg:text-[length:calc(12*var(--u))]">Volta Jewelry</p>
            <p className="mt-2.5 text-[13px] leading-[1.6] text-white/90 lg:mt-[calc(8*var(--u))] lg:text-[length:calc(12*var(--u))]">
              Gold plated jewelry for every day and silver idols for every prayer, made to be treasured for many years.
            </p>
          </div>

          {/* scroll indicator */}
          <a href="#jewelry" aria-label="Scroll to jewelry" className="hero-fade absolute hidden lg:block lg:left-1/2 lg:bottom-[calc(36*var(--u))] lg:h-[calc(66*var(--u))] lg:w-[calc(9*var(--u))] lg:-translate-x-1/2">
            <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white" />
            <svg viewBox="0 0 9 6" className="absolute bottom-0 left-0 w-full" aria-hidden><path d="M.5 1 4.500 5 8.500 1" fill="none" stroke="#fff" strokeWidth="0.8" /></svg>
          </a>

          {/* glass cards */}
          <div className="font-hero lg:absolute lg:right-[calc(44*var(--u))] lg:bottom-[calc(44*var(--u))] lg:w-[calc(255*var(--u))]">
            <div className={`hero-card flex gap-[calc(15*var(--u))] rounded-[calc(12*var(--u))] p-[6px] lg:p-[calc(6*var(--u))] ${glass}`}>
              <img src={images.hero.necklace} alt="Volta crescent moon necklace" loading="lazy" className="aspect-square w-[115px] shrink-0 rounded-lg object-cover lg:w-[calc(115*var(--u))] lg:rounded-[calc(8*var(--u))]" />
              <div className="flex min-w-0 flex-col justify-center">
                <p className="uppercase leading-[1.3] tracking-[0.01em] lg:text-[length:calc(12.4*var(--u))]">
                  Plunge into the<br />world of<br />exquisite
                </p>
                <a href="#jewelry" className="mt-2.5 grid lg:mt-[calc(10*var(--u))] w-fit place-items-center rounded-[4px] bg-white px-3 py-1 text-[9px] text-black lg:h-[calc(18*var(--u))] lg:w-[calc(50*var(--u))] lg:rounded-[calc(4*var(--u))] lg:p-0 lg:text-[length:calc(8*var(--u))]">
                  View More
                </a>
              </div>
            </div>
            <div className={`hero-card mt-2 grid grid-cols-2 gap-1.5 rounded-[calc(12*var(--u))] p-[6px] lg:mt-[calc(7*var(--u))] lg:gap-[calc(6*var(--u))] lg:p-[calc(6*var(--u))] ${glass}`}>
              <img src={images.hero.ring} alt="Volta twist ring" loading="lazy" className="aspect-[115/110] w-full rounded-lg object-cover lg:rounded-[calc(8*var(--u))]" />
              <img src={images.product.silverBracelet} alt="Volta infinity chain bracelet" loading="lazy" className="aspect-[115/110] w-full rounded-lg object-cover lg:rounded-[calc(8*var(--u))]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
