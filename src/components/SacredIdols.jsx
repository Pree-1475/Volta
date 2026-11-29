import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Reveal from './Reveal.jsx'
import Magnetic from './Magnetic.jsx'
import { reducedNow, useMedia } from '../hooks.js'
import { silverIdols as idols, inr } from '../products.js'

gsap.registerPlugin(ScrollTrigger)

const N = idols.length
const STEP = 360 / N
const RADIUS = 230
const mod = (n, m) => ((n % m) + m) % m

// ---- faint golden dust drifting upward (small canvas, ~30 particles, only runs while visible)
function DustCanvas() {
  const cv = useRef()
  useEffect(() => {
    if (reducedNow()) return
    const c = cv.current
    const ctx = c.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let w = 0
    let h = 0
    const sprite = (hex) => {
      const s = document.createElement('canvas')
      s.width = s.height = 32
      const g = s.getContext('2d')
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16)
      gr.addColorStop(0, hex + 'ff'); gr.addColorStop(0.4, hex + '66'); gr.addColorStop(1, hex + '00')
      g.fillStyle = gr
      g.fillRect(0, 0, 32, 32)
      return s
    }
    const sprites = { gold: sprite('#D9B26F'), silver: sprite('#FAF6EF') }
    const rand = (a, b) => a + Math.random() * (b - a)
    const mk = (spawnBelow) => ({
      x: rand(0, w), y: spawnBelow ? h + rand(10, 80) : rand(0, h),
      r: rand(3, 8), vy: rand(10, 26), ph: rand(0, 6.28), sway: rand(6, 16), a: rand(0.28, 0.6),
      s: Math.random() < 0.8 ? sprites.gold : sprites.silver,
    })
    let ps = []
    const resize = () => {
      w = c.clientWidth; h = c.clientHeight
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!ps.length) ps = Array.from({ length: window.innerWidth < 768 ? 14 : 30 }, () => mk(false))
    }
    const ro = new ResizeObserver(resize)
    ro.observe(c)
    resize()

    let t = 0
    const tick = (_, delta) => {
      const dt = Math.min(delta, 50) / 1000
      t += dt
      ctx.clearRect(0, 0, w, h)
      for (const p of ps) {
        p.y -= p.vy * dt
        p.x += Math.sin(t * 0.5 + p.ph) * p.sway * dt
        if (p.y < -20) Object.assign(p, mk(true))
        const fade = Math.max(0, Math.min(1, p.y / (h * 0.18), (h - p.y) / (h * 0.1)))
        ctx.globalAlpha = p.a * fade
        ctx.drawImage(p.s, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2)
      }
    }
    let on = false
    const set = (v) => { if (v === on) return; on = v; v ? gsap.ticker.add(tick) : gsap.ticker.remove(tick) }
    const io = new IntersectionObserver(([e]) => set(e.isIntersecting))
    io.observe(c)
    return () => { io.disconnect(); ro.disconnect(); set(false) }
  }, [])
  return <canvas ref={cv} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
}

function Mandala({ svgRef }) {
  const rings = [60, 90, 120, 150, 180]
  return (
    <svg ref={svgRef} viewBox="-200 -200 400 400" className="w-full h-full" fill="none" stroke="#B8925A" strokeWidth="0.6">
      {rings.map((r, k) => (
        <g key={r}>
          <circle r={r} opacity={0.5} />
          {Array.from({ length: 12 + k * 4 }).map((_, i, a) => (
            <ellipse key={i} rx={r / 7} ry={r / 2.6} cy={-r / 2} transform={`rotate(${(360 / a.length) * i + k * 7})`} opacity={0.55} />
          ))}
        </g>
      ))}
      {Array.from({ length: 24 }).map((_, i) => (
        <line key={i} y1={-190} y2={-40} transform={`rotate(${i * 15})`} opacity={0.3} />
      ))}
      <circle r={190} opacity={0.6} />
    </svg>
  )
}

export default function SacredIdols() {
  const root = useRef()
  const ring = useRef()
  const featured = useRef()
  const panel = useRef()
  const mandala = useRef()
  const drift = useRef(0)
  const rotIdx = useRef(0) // continuous carousel index (can run past 0..N-1 so it always takes the short way round)
  const drag = useRef({ moved: false })
  const first = useRef(true)
  const [active, setActive] = useState(0)
  const [drawn, setDrawn] = useState(() => reducedNow())

  const flat = useMedia('(max-width: 767px)') // phones: a flat swipeable strip instead of the 3D ring

  const spin = () => ring.current &&
    gsap.to(ring.current, { rotationY: -rotIdx.current * STEP + drift.current, duration: 1.1, ease: 'power3.out', overwrite: true })

  const select = (i) => {
    if (!ring.current) { setActive(mod(i, N)); return }
    let d = mod(i - rotIdx.current, N)
    if (d > N / 2) d -= N
    rotIdx.current += d
    setActive(mod(rotIdx.current, N))
    spin()
  }

  // scroll rotates the carousel a little
  useLayoutEffect(() => {
    if (reducedNow()) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current, start: 'top bottom', end: 'bottom top',
        onUpdate: (self) => { drift.current = (self.progress - 0.5) * 140; spin() },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  // mandala draws itself when the section enters view, then starts rotating
  useLayoutEffect(() => {
    if (reducedNow()) return
    const els = mandala.current.querySelectorAll('circle,ellipse,line')
    els.forEach((e) => e.setAttribute('pathLength', '1'))
    gsap.set(els, { strokeDasharray: 1, strokeDashoffset: 1 })
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current, start: 'top 65%', once: true,
        onEnter: () => gsap.to(els, {
          strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: { amount: 1.6 },
          onComplete: () => { gsap.set(els, { clearProps: 'strokeDasharray,strokeDashoffset' }); setDrawn(true) },
        }),
      })
    }, root)
    return () => ctx.revert()
  }, [])

  useEffect(() => {
    if (first.current) { first.current = false; return }
    gsap.fromTo(featured.current, { clipPath: 'inset(100% 0 0 0)', scale: 1.1 }, { clipPath: 'inset(0% 0 0 0)', scale: 1, duration: 1, ease: 'power4.inOut' })
    gsap.fromTo(panel.current.children, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: 'power3.out' })
  }, [active])

  // drag the carousel; on release it snaps to the nearest idol
  const onDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (!ring.current) return
    const d = drag.current
    d.moved = false
    const x0 = e.clientX
    const base = Number(gsap.getProperty(ring.current, 'rotationY'))
    gsap.killTweensOf(ring.current)
    const move = (ev) => {
      const dx = ev.clientX - x0
      if (!d.moved && Math.abs(dx) > 4) d.moved = true
      if (d.moved) gsap.set(ring.current, { rotationY: base + dx * 0.35 })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      if (!d.moved) return
      const cur = Number(gsap.getProperty(ring.current, 'rotationY'))
      rotIdx.current = Math.round(-(cur - drift.current) / STEP)
      setActive(mod(rotIdx.current, N))
      spin()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); select(active + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); select(active - 1) }
  }
  const onClickCapture = (e) => {
    if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false }
  }

  const idol = idols[active]

  return (
    <section id="sacred-idols" ref={root} className="relative overflow-hidden px-5 md:px-10 py-24 md:py-36 bg-cream">
      {/* warm glow */}
      <div className="pointer-events-none absolute inset-0" style={{
        background:
          'radial-gradient(60% 50% at 50% 38%, rgba(232,190,120,0.5), transparent 70%), radial-gradient(45% 40% at 78% 30%, rgba(250,246,239,0.85), transparent 70%), radial-gradient(40% 40% at 15% 85%, rgba(243,235,221,0.9), transparent 70%), radial-gradient(40% 40% at 90% 15%, rgba(230,216,195,0.9), transparent 70%)',
      }} />
      {/* golden dust */}
      <DustCanvas />
      {/* mandala: draws itself, then rotates (rotation lives on an inner node so it never fights the centring transform) */}
      <div className="pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[900px] max-w-[160vw] aspect-square opacity-40">
        <div className={`h-full w-full ${drawn ? 'animate-spin-slow' : ''}`}>
          <Mandala svgRef={mandala} />
        </div>
      </div>

      <div className="relative mx-auto max-w-[1300px]">
        <div className="text-center mb-12 md:mb-16">
          <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-5">Silver Idols</p>
          <Reveal className="font-display text-5xl md:text-7xl leading-[0.98]">
            Divine <span className="accent text-gold">Silver</span>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-center">
          <div className="flex min-w-0 flex-col items-center">
            <div className="relative w-full max-w-[420px]">
              {/* slow pulsing diya glow behind the featured idol */}
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-x-[14%] -inset-y-[10%] animate-diya rounded-full blur-2xl"
                style={{ background: 'radial-gradient(closest-side, rgba(255,178,84,0.8), rgba(255,140,50,0.34) 52%, rgba(255,140,50,0) 100%)' }}
              />
              <div className="relative w-full aspect-[3/4] overflow-hidden border border-gold/50 bg-sand shadow-[0_40px_80px_-30px_rgba(120,80,20,0.45)]" style={{ borderRadius: '999px 999px 28px 28px' }}>
                <img ref={featured} src={idol.images[0]} alt={idol.name} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            </div>

            {/* carousel: 3D ring on desktop (click or drag), flat swipe strip on phones */}
            {flat ? (
              <div
                role="region" aria-roledescription="carousel" aria-label="Silver idols. Swipe, or use the left and right arrow keys." tabIndex={0} onKeyDown={onKeyDown}
                className="t-region mt-10 flex w-full snap-x gap-3 overflow-x-auto no-scrollbar px-1 pb-2"
              >
                {idols.map((d, i) => (
                  <button
                    key={d.name} onClick={() => select(i)} aria-label={d.name} aria-pressed={i === active}
                    className={`h-[112px] w-[84px] shrink-0 snap-center overflow-hidden border-2 bg-sand transition-colors duration-500 ${i === active ? 'border-gold' : 'border-ivory'}`}
                    style={{ borderRadius: '999px 999px 12px 12px' }}
                  >
                    <img src={d.images[0]} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : (
            <div
              className="t-region relative mt-14 h-[200px] w-full [perspective:1100px] touch-pan-y select-none"
              role="region" aria-roledescription="carousel" aria-label="Silver idols. Drag, or use the left and right arrow keys." tabIndex={0} onKeyDown={onKeyDown}
              onPointerDown={onDown}
              onClickCapture={onClickCapture}
            >
              <div ref={ring} className="absolute left-1/2 top-0 h-full w-[96px] -ml-[48px] [transform-style:preserve-3d]">
                {idols.map((d, i) => (
                  <button
                    key={d.name}
                    onClick={() => select(i)}
                    aria-label={d.name}
                    className="absolute inset-0 [backface-visibility:hidden]"
                    style={{ transform: `rotateY(${i * STEP}deg) translateZ(${RADIUS}px)` }}
                  >
                    <span className={`block h-full w-full overflow-hidden border-2 transition-colors duration-500 ${i === active ? 'border-gold' : 'border-ivory'} bg-sand`} style={{ borderRadius: '999px 999px 12px 12px' }}>
                      <img src={d.images[0]} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
            )}
          </div>

          <div ref={panel} className="max-w-md mx-auto lg:mx-0 text-center lg:text-left">
            <p className="text-[11px] tracking-[0.3em] uppercase text-gold">{String(active + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}</p>
            <h3 className="font-display text-6xl md:text-7xl mt-3 leading-none"><span className="accent">{idol.deity}</span></h3>
            <dl className="mt-8 divide-y divide-ink/10 border-y border-ink/10 text-left">
              {[['Material', idol.material], ['Height', `${idol.height} in`], ['Weight', `${idol.weight} g`], ['Price', inr(idol.price)]].map(([k, v]) => (
                <div key={k} className="flex justify-between py-3.5">
                  <dt className="text-[11px] tracking-[0.25em] uppercase text-ink/50 pt-0.5">{k}</dt>
                  <dd className={k === 'Price' ? 'num text-3xl' : 'text-[15px]'}>{v}</dd>
                </div>
              ))}
            </dl>
            <Magnetic><button className="mt-8 rounded-full bg-ink text-ivory px-9 py-4 text-sm tracking-wide hover:bg-gold transition-colors duration-300">
              Add to Cart
            </button></Magnetic>
          </div>
        </div>
      </div>
    </section>
  )
}
