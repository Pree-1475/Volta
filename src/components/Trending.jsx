import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Reveal from './Reveal.jsx'
import Magnetic from './Magnetic.jsx'
import Img from './Img.jsx'
import { reducedNow } from '../hooks.js'
import { images } from '../images.js'

gsap.registerPlugin(ScrollTrigger)

const Arrow = () => (
  <span className="absolute top-4 right-4 grid place-items-center w-11 h-11 rounded-full bg-ivory/90 text-ink transition-transform duration-500 group-hover:rotate-[45deg]">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
  </span>
)

function Tile({ img, title, sub, className = '' }) {
  return (
    <a href="#collections" data-cursor="view" className={`tile group relative block overflow-hidden rounded-[24px] bg-sand ${className}`}>
      <Img src={img} alt={title} className="absolute inset-0 h-full w-full object-cover group-hover:scale-110" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
      <Arrow />
      <div className="absolute left-6 bottom-6 text-ivory">
        <h3 className="font-display text-3xl md:text-4xl leading-none">{title}</h3>
        {sub && <p className="mt-2 text-[11px] tracking-[0.25em] uppercase text-ivory/75">{sub}</p>}
      </div>
    </a>
  )
}

function Promo({ className = '' }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText('VOLTA15') } catch { /* clipboard unavailable */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button onClick={copy} className={`tile group relative overflow-hidden rounded-[24px] bg-sand border border-gold/40 p-6 text-left flex flex-col justify-between ${className}`}>
      <Arrow />
      <p className="text-[11px] tracking-[0.3em] uppercase text-gold">Limited offer</p>
      <div>
        <p className="num text-7xl md:text-8xl leading-none">15<span className="accent text-gold">% off</span></p>
        <p className="mt-4 text-sm text-ink/70">Use code <span className="font-medium tracking-[0.15em] border border-dashed border-ink/40 rounded-full px-3 py-1 ml-1">VOLTA15</span></p>
        <p className="mt-3 text-[11px] tracking-[0.2em] uppercase text-ink/50">{copied ? 'Copied to clipboard ✓' : 'Tap to copy'}</p>
      </div>
    </button>
  )
}

export default function Trending() {
  const root = useRef()
  useLayoutEffect(() => {
    if (reducedNow()) return
    const ctx = gsap.context(() => {
      gsap.from('.tile', {
        rotateX: 25, y: 70, opacity: 0, transformOrigin: 'center bottom', transformPerspective: 900,
        duration: 1.1, ease: 'power3.out', stagger: 0.12,
        scrollTrigger: { trigger: '.bento', start: 'top 85%', once: true },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section id="trending" ref={root} className="px-5 md:px-10 py-24 md:py-36 bg-ivory">
      <div className="mx-auto max-w-[1300px]">
        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-8 lg:gap-16 items-end mb-12 md:mb-16">
          <div>
            <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-5">Trending now</p>
            <Reveal className="font-display text-5xl md:text-7xl leading-[0.98]">
              Timeless elegance, <span className="accent text-gold">crafted to shine</span>
            </Reveal>
          </div>
          <div>
            <p className="text-[15px] leading-relaxed text-ink/70 max-w-md">
              Every Volta piece is finished by hand. Explore the designs our community
              keeps coming back to, from everyday gold plated pieces to pure silver idols.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Magnetic><a href="#jewelry" className="rounded-full bg-ink text-ivory px-7 py-3.5 text-sm tracking-wide hover:bg-gold transition-colors duration-300">Shop Now</a></Magnetic>
              <Magnetic><a href="#collections" className="rounded-full border border-ink/25 px-7 py-3.5 text-sm tracking-wide hover:bg-ink hover:text-ivory transition-colors duration-300">View Lookbook</a></Magnetic>
            </div>
          </div>
        </div>

        <div className="bento grid grid-cols-1 md:grid-cols-3 md:grid-rows-2 gap-4 md:gap-5 md:h-[720px]">
          <Tile className="md:row-span-2 min-h-[420px]" img={images.trending.signature} title="Signature Collection" sub="Heirloom gold" />
          <Tile className="min-h-[260px]" img={images.trending.necklaces} title="Necklaces" />
          <Tile className="min-h-[260px]" img={images.trending.rings} title="Rings" />
          <Promo className="min-h-[260px]" />
          <Tile className="min-h-[260px]" img={images.trending.idols} title="Silver Idols" sub="Pure silver" />
        </div>
      </div>
    </section>
  )
}
