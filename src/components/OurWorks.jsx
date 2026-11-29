import { useRef, useState } from 'react'
import Reveal from './Reveal.jsx'
import Magnetic from './Magnetic.jsx'
import Img from './Img.jsx'
import { useMedia } from '../hooks.js'
import { works, CATEGORY } from '../products.js'

const N = works.length

export default function OurWorks() {
  const [index, setIndex] = useState(0)
  const drag = useRef({ x: 0, moved: false, down: false })
  const flat = useMedia('(max-width: 767px)') // phones: no 3D, just a flat scaled slider

  const go = (d) => setIndex((i) => (i + d + N) % N)

  const onDown = (e) => { drag.current = { x: e.clientX, moved: false, down: true } }
  const onMove = (e) => {
    if (drag.current.down && Math.abs(e.clientX - drag.current.x) > 6) drag.current.moved = true
  }
  const onUp = (e) => {
    const d = drag.current
    if (!d.down) return
    d.down = false
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
  }

  return (
    <section id="works" className="relative overflow-hidden py-24 md:py-32 bg-ivory border-t border-ink/10">
      <Reveal className="text-center font-body font-medium uppercase tracking-[-0.04em] leading-[0.85] text-[17vw] md:text-[15vw] text-ink">
        Our Works
      </Reveal>

      <div
        role="region" aria-roledescription="carousel" aria-label="Our works. Use the left and right arrow keys to browse." tabIndex={0} onKeyDown={onKeyDown}
        className={`t-region relative mt-10 md:mt-14 h-[460px] md:h-[540px] ${flat ? '' : '[perspective:1400px]'} select-none touch-pan-y cursor-grab active:cursor-grabbing [--gap:150px] md:[--gap:260px]`}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} onPointerCancel={onUp}
      >
        {works.map((w, i) => {
          let d = i - index
          if (d > N / 2) d -= N
          if (d < -N / 2) d += N
          const a = Math.abs(d)
          const center = d === 0
          return (
            <figure
              key={w.name}
              data-cursor="view"
              onClick={() => { if (!drag.current.moved && !center) go(d) }}
              className="absolute left-1/2 top-1/2 w-[240px] md:w-[320px] h-[380px] md:h-[470px] -ml-[120px] md:-ml-[160px] -mt-[190px] md:-mt-[235px] overflow-hidden rounded-[24px] border border-ink/10 bg-cream shadow-[0_30px_60px_-25px_rgba(20,18,16,0.4)] transition-all duration-[800ms] ease-[cubic-bezier(.22,.8,.25,1)]"
              style={{
                transform: flat
                  ? `translateX(calc(var(--gap) * ${d})) scale(${center ? 1.04 : 0.88})`
                  : `translateX(calc(var(--gap) * ${d})) translateZ(${-a * 140}px) rotateY(${center ? 0 : d > 0 ? -30 : 30}deg) scale(${center ? 1.08 : 0.86})`,
                opacity: a > 2 ? 0 : 1 - a * 0.18,
                zIndex: 10 - a,
                pointerEvents: a > 2 ? 'none' : 'auto',
              }}
            >
              <Img src={w.images[0]} alt={w.name} smooth={false} draggable={false} className="h-full w-full object-cover pointer-events-none" />
              <figcaption className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-ink/70 to-transparent text-ivory">
                <p className="text-[10px] tracking-[0.25em] uppercase text-ivory/70">{CATEGORY[w.category].label}</p>
                <p className="font-display text-2xl">{w.name}</p>
              </figcaption>
            </figure>
          )
        })}
      </div>

      <div className="mt-10 flex items-center justify-center gap-5">
        <Magnetic><button onClick={() => go(-1)} aria-label="Previous" className="grid place-items-center w-14 h-14 rounded-full border border-ink/25 hover:bg-ink hover:text-ivory transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        </button></Magnetic>
        <span className="num text-2xl tabular-nums w-20 text-center">{String(index + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}</span>
        <Magnetic><button onClick={() => go(1)} aria-label="Next" className="grid place-items-center w-14 h-14 rounded-full bg-ink text-ivory hover:bg-gold transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button></Magnetic>
      </div>
    </section>
  )
}
