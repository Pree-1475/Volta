import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { products, getProduct, byCategory, inr, CATEGORY } from '../products.js'
import ProductCard, { Stars } from '../components/ProductCard.jsx'
import Magnetic from '../components/Magnetic.jsx'
import { sharedLayoutId } from '../components/SharedTransition.jsx'
import { reducedNow, useMedia } from '../hooks.js'

const ProductModel = lazy(() => import('../components/ProductModel.jsx'))

// Size / length selectors by category. Idol heights come from the product's own options.
const SIZES = {
  rings: { label: 'Ring size (IN)', opts: ['12', '13', '14', '15', '16', '17'] },
  bracelets: { label: 'Bracelet length', opts: ['6.5"', '7"', '7.5"'] },
  necklaces: { label: 'Necklace length', opts: ['16"', '18"', '20"'] },
}
// Finish options for gold plated jewelry. `c` = swatch, `metal` = 3D model colour, `tint` = readable text colour on ivory.
// (Idols are pure silver, so they get the purity chip instead of finish swatches.)
const FINISHES = [
  { n: 'Yellow Gold Plated', c: '#D9B26F', metal: '#E6C27E', tint: '#94702B' },
  { n: 'Rose Gold Plated', c: '#E0A98F', metal: '#F0B9A2', tint: '#B0563F' },
]
// Which categories round out a look
const LOOK_FROM = { rings: ['bracelets', 'necklaces'], bracelets: ['rings', 'necklaces'], necklaces: ['rings', 'bracelets'], idols: ['idols'] }

const ease = [0.22, 1, 0.36, 1]

function Accordion({ title, children, open: initial = false }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className="border-b border-ink/15">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full flex items-center justify-between py-5 text-left">
        <span className="font-display text-2xl">{title}</span>
        <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.4, ease }} className="text-2xl leading-none text-gold">+</motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease }}
            style={{ overflow: 'hidden' }}
          >
            <div className="pb-5 text-[15px] leading-relaxed text-ink/70">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const fmtDate = (d) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(d)

// Fake delivery estimate: 3–5 working days from today, derived from the pincode
function PincodeChecker() {
  const [pin, setPin] = useState('')
  const [res, setRes] = useState(null)
  const check = (e) => {
    e.preventDefault()
    if (!/^[1-9]\d{5}$/.test(pin)) { setRes({ ok: false }); return }
    let days = 3 + ([...pin].reduce((a, d) => a + Number(d), 0) % 3)
    const d = new Date()
    while (days > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) days-- } // skip Sundays
    setRes({ ok: true, date: fmtDate(d) })
  }
  return (
    <div className="mt-7">
      <p className="text-[11px] tracking-[0.25em] uppercase text-ink/55 mb-3">Check delivery</p>
      <form onSubmit={check} className="flex gap-2" noValidate>
        <input
          value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setRes(null) }}
          inputMode="numeric" autoComplete="postal-code" placeholder="Enter 6-digit pincode" aria-label="Delivery pincode"
          className="min-w-0 flex-1 rounded-full border border-ink/25 bg-transparent px-5 py-3 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-ink focus-visible:ring-2 focus-visible:ring-gold"
        />
        <button type="submit" className="shrink-0 rounded-full border border-ink px-6 py-3 text-sm tracking-wide transition-colors hover:bg-ink hover:text-ivory">Check</button>
      </form>
      <div aria-live="polite" className="min-h-[1.75rem]">
        <AnimatePresence mode="wait">
          {res && (
            <motion.p
              key={res.ok ? res.date : 'err'}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease }}
              className="mt-3 flex items-center gap-2 text-sm text-ink"
            >
              {res.ok ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B8925A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  Delivery by <span className="font-medium">{res.date}</span> · Free shipping
                </>
              ) : (
                <>
                  <span aria-hidden className="grid h-4 w-4 place-items-center rounded-full border border-gold text-[10px] leading-none text-gold">!</span>
                  Please enter a valid 6-digit pincode.
                </>
              )}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

const Badge = ({ icon, label }) => (
  <li className="flex items-center gap-3 text-[13px] text-ink/75">
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/50 text-gold">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{icon}</svg>
    </span>
    {label}
  </li>
)

// Slow 3D turn of the idol photo (idols have no 3D model)
function IdolTurn({ src, alt, still = false }) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden bg-gradient-to-b from-cream via-ivory to-sand/80 [perspective:1100px]">
      <div className="pointer-events-none absolute inset-x-[18%] bottom-[7%] h-[6%] rounded-full bg-ink/20 blur-xl" />
      <div className={`${still ? '' : 'animate-idol-turn'} relative aspect-[3/4] h-[80%] [transform-style:preserve-3d]`}>
        <div className="absolute inset-0 overflow-hidden border border-gold/60 bg-sand shadow-[0_40px_70px_-25px_rgba(120,80,20,0.5)]" style={{ borderRadius: '999px 999px 24px 24px' }}>
          <img src={src} alt={alt} draggable={false} className="h-full w-full object-cover" />
        </div>
      </div>
    </div>
  )
}

function ProductView({ p }) {
  const isIdol = p.category === 'idols'
  const gallery = p.images
  const n3d = gallery.length // index of the 360° / 3D slot

  const [active, setActive] = useState(0)
  const [seen3d, setSeen3d] = useState(false)
  const [zoom, setZoom] = useState({ on: false, x: 50, y: 50 })
  const [finish, setFinish] = useState(0)
  const [sz, setSz] = useState(isIdol ? p.height : SIZES[p.category].opts[0])
  const [qty, setQty] = useState(1)
  const [liked, setLiked] = useState(false)
  const [added, setAdded] = useState(false)
  const [showBar, setShowBar] = useState(false)
  const buttonsRow = useRef()
  const reduced = reducedNow()
  const mobile = useMedia('(max-width: 767px)') // phones: the 3D slot is a static preview, no canvas / CSS 3D

  useEffect(() => {
    const prev = document.title
    document.title = `${isIdol ? p.baseName : p.name} — Volta`
    return () => { document.title = prev }
  }, [p, isIdol])

  // sticky mini bar: slides up once the main Add to Bag row has scrolled out of view (above the viewport)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(buttonsRow.current)
    return () => io.disconnect()
  }, [])

  const pick3d = () => { setActive(n3d); setSeen3d(true) }
  const on3d = active === n3d

  // idols: price, MRP, weight and name follow the selected height
  const opt = isIdol ? p.options.find((o) => o.height === sz) : null
  const price = opt ? opt.price : p.price
  const mrp = opt ? opt.mrp : p.mrp
  const title = isIdol ? `${p.baseName} – ${sz} inch` : p.name
  const titleNode = isIdol ? <>{p.baseName} – <span className="num">{sz}</span> inch</> : p.name
  const off = Math.round(((mrp - price) / mrp) * 100)
  const fin = FINISHES[finish]

  // Complete the Look: pieces from the other categories (or other deities for idols), then "You May Also Like"
  const look = LOOK_FROM[p.category].flatMap((cat) => {
    const list = byCategory(cat)
    const start = cat === p.category ? list.findIndex((x) => x.id === p.id) + 1 : 0
    return [...list.slice(start), ...list.slice(0, start)].filter((x) => x.id !== p.id).slice(0, cat === p.category ? 4 : 2)
  })
  const lookIds = new Set(look.map((x) => x.id))
  const related = [...byCategory(p.category), ...products].filter((x, i, a) => x.id !== p.id && !lookIds.has(x.id) && a.indexOf(x) === i).slice(0, 8)

  const onMove = (e) => {
    if (on3d) return
    const r = e.currentTarget.getBoundingClientRect()
    setZoom({ on: true, x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
  }
  const add = () => { setAdded(true); setTimeout(() => setAdded(false), 1800) }

  return (
    <main id="main" tabIndex={-1} className="bg-ivory pt-28 md:pt-32 outline-none">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10">
        <nav className="mb-6" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center text-[11px] tracking-[0.2em] uppercase text-ink/50">
            <li><Link to="/" className="hover:text-ink">Home</Link></li>
            <li aria-hidden className="mx-2">/</li>
            <li><Link to={isIdol ? '/#sacred-idols' : `/?c=${p.category}#collections`} className="hover:text-ink">{isIdol ? 'Silver Idols' : CATEGORY[p.category].name}</Link></li>
            <li aria-hidden className="mx-2">/</li>
            <li aria-current="page" className="text-ink">{isIdol ? p.baseName : p.name}</li>
          </ol>
        </nav>

        <div className="grid lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-16 items-start">
          {/* gallery */}
          <div className="flex flex-col-reverse md:flex-row gap-3 md:gap-4">
            <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-visible no-scrollbar">
              {gallery.map((g, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`shrink-0 w-[68px] h-[84px] md:w-[84px] md:h-[104px] overflow-hidden rounded-2xl border-2 transition-colors ${active === i ? 'border-gold' : 'border-transparent opacity-70 hover:opacity-100'}`}
                >
                  <img src={g} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </button>
              ))}
              {/* 360° / 3D slot */}
              <button
                onClick={pick3d}
                aria-label={mobile ? 'Close-up preview' : '360 degree 3D view'}
                className={`grid shrink-0 w-[68px] h-[84px] md:w-[84px] md:h-[104px] place-items-center rounded-2xl border-2 bg-cream transition-colors ${on3d ? 'border-gold' : 'border-transparent opacity-80 hover:opacity-100'}`}
              >
                <span className="flex flex-col items-center gap-1.5 text-gold">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M12 3 4 7.5v9L12 21l8-4.5v-9Z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
                  </svg>
                  <span className="text-[11px] tracking-[0.12em] text-ink">{mobile ? 'Preview' : '360°'}</span>
                </span>
              </button>
            </div>

            <motion.div
              layoutId={sharedLayoutId(p.id)}
              data-shared-main
              data-cursor={on3d ? undefined : 'view'}
              style={{ borderRadius: 28 }}
              className="relative flex-1 aspect-[4/5] overflow-hidden border border-ink/10 bg-sand md:cursor-zoom-in"
              onMouseMove={onMove}
              onMouseLeave={() => setZoom((z) => ({ ...z, on: false }))}
            >
              {gallery.map((g, i) => (
                <img
                  key={i}
                  src={g}
                  alt={i === 0 ? title : ''}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out ${active === i ? 'opacity-100' : 'opacity-0'}`}
                  style={{ transform: active === i && zoom.on ? 'scale(1.9)' : 'scale(1)', transformOrigin: `${zoom.x}% ${zoom.y}%` }}
                />
              ))}

              {/* 360° / 3D view: interactive model for jewelry, slow CSS 3D turn for idols */}
              <div className={`absolute inset-0 transition-opacity duration-700 ${on3d ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden={!on3d}>
                {isIdol ? (
                  <IdolTurn src={gallery[0]} alt={`${p.baseName}, slowly turning`} still={mobile} />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-cream via-ivory to-sand/70">
                    {mobile && <img src={gallery[Math.min(1, gallery.length - 1)]} alt={`${p.name}, close-up`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
                    {seen3d && !mobile && (
                      <Suspense fallback={null}>
                        <ProductModel category={p.category} color={fin.metal} active={on3d} reduced={reduced} />
                      </Suspense>
                    )}
                  </div>
                )}
                <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-ivory/90 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] backdrop-blur" data-badge>
                  <span className="h-2 w-2 rounded-full transition-colors duration-500" style={{ background: isIdol ? '#E6D8C3' : fin.metal }} />
                  <span className="transition-colors duration-500" style={{ color: isIdol ? 'rgba(20,18,16,0.65)' : fin.tint }}>
                    {isIdol ? `${p.purity} silver${mobile ? '' : ' · 360°'}` : `${fin.n}${mobile ? '' : ' · 3D'}`}
                  </span>
                </div>
                {!mobile && (
                  <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-[11px] tracking-[0.2em] uppercase text-ink/45">
                    {isIdol ? 'Slowly turning' : 'Drag to rotate'}
                  </p>
                )}
              </div>

              {isIdol && !on3d && <span className="absolute top-4 left-4 rounded-full bg-ink text-ivory text-[10px] tracking-[0.2em] uppercase px-3 py-1.5">Pure Silver</span>}
            </motion.div>
          </div>

          {/* sticky info */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease }}
            className="lg:sticky lg:top-28"
          >
            <h1 className="font-display text-4xl md:text-6xl leading-[1.02]">{titleNode}</h1>
            <div className="mt-4 flex items-center gap-3">
              <Stars n={p.rating} size={16} />
              <span className="text-sm text-ink/60">{p.rating}.0 · {p.reviews} reviews</span>
            </div>
            <div className="mt-5 flex items-baseline gap-3 flex-wrap">
              <span className="num text-5xl">{inr(price)}</span>
              <span className="text-lg text-ink/45 line-through">{inr(mrp)}</span>
              <span className="text-sm text-gold tracking-wide">{off}% off</span>
            </div>
            <p className="text-xs text-ink/50 mt-1">Inclusive of all taxes · Free shipping</p>

            {isIdol ? (
              <>
                <div className="mt-8">
                  <p className="text-[11px] tracking-[0.25em] uppercase text-ink/55 mb-3">Silver purity</p>
                  <p className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-cream px-4 py-2 text-sm">
                    <span className="w-2 h-2 rounded-full bg-sand ring-1 ring-ink/30" />
                    {p.purity} {p.purity === 999 ? 'pure silver' : 'sterling silver'} · Hallmarked
                  </p>
                </div>
                <div className="mt-7">
                  <p className="text-[11px] tracking-[0.25em] uppercase text-ink/55 mb-3">Height — <span className="text-ink">{sz} inch · {opt.weight} g</span></p>
                  <div className="flex flex-wrap gap-2.5">
                    {p.options.map((o) => (
                      <button
                        key={o.height}
                        onClick={() => setSz(o.height)}
                        aria-pressed={sz === o.height}
                        className={`min-w-[64px] rounded-full border px-5 py-2.5 text-sm transition-colors ${sz === o.height ? 'bg-ink text-ivory border-ink' : 'border-ink/25 hover:border-ink'}`}
                      >
                        {o.height}&quot;
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="mt-8">
                  <p className="text-[11px] tracking-[0.25em] uppercase text-ink/55 mb-3">Finish — <span className="transition-colors duration-500" style={{ color: fin.tint }}>{fin.n}</span></p>
                  <div className="flex gap-3">
                    {FINISHES.map((s, i) => (
                      <button
                        key={s.n}
                        onClick={() => setFinish(i)}
                        aria-label={s.n} aria-pressed={finish === i}
                        className={`w-11 h-11 rounded-full p-[3px] border-2 transition-colors ${finish === i ? 'border-ink' : 'border-transparent hover:border-ink/30'}`}
                      >
                        <span className="block h-full w-full rounded-full" style={{ background: `linear-gradient(135deg, #fff8 0%, ${s.c} 45%, ${s.c} 100%)` }} />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-7">
                  <p className="text-[11px] tracking-[0.25em] uppercase text-ink/55 mb-3">{SIZES[p.category].label}</p>
                  <div className="flex flex-wrap gap-2.5">
                    {SIZES[p.category].opts.map((o) => (
                      <button
                        key={o}
                        onClick={() => setSz(o)}
                        aria-pressed={sz === o}
                        className={`min-w-[52px] rounded-full border px-4 py-2.5 text-sm transition-colors ${sz === o ? 'bg-ink text-ivory border-ink' : 'border-ink/25 hover:border-ink'}`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="mt-7 flex items-center gap-4">
              <div className="flex items-center rounded-full border border-ink/25">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="w-12 h-12 text-xl hover:text-gold">−</button>
                <span className="w-8 text-center tabular-nums" aria-live="polite">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(9, q + 1))} aria-label="Increase quantity" className="w-12 h-12 text-xl hover:text-gold">+</button>
              </div>
              <p className="text-sm text-ink/55">Total <span className="text-ink font-medium">{inr(price * qty)}</span></p>
            </div>

            <div ref={buttonsRow} className="mt-6 flex flex-wrap gap-3">
              <Magnetic><button onClick={add} className="flex-1 min-w-[180px] rounded-full bg-ink text-ivory py-4 text-sm tracking-wide hover:bg-gold transition-colors">
                {added ? 'Added to Bag ✓' : 'Add to Bag'}
              </button></Magnetic>
              <Magnetic><button className="flex-1 min-w-[140px] rounded-full border border-ink py-4 text-sm tracking-wide hover:bg-ink hover:text-ivory transition-colors">Buy Now</button></Magnetic>
              <button
                onClick={() => setLiked((l) => !l)}
                aria-label="Wishlist" aria-pressed={liked}
                className="grid place-items-center w-14 h-14 rounded-full border border-ink/25 hover:border-ink transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill={liked ? '#B8925A' : 'none'} stroke={liked ? '#B8925A' : '#141210'} strokeWidth="1.5" strokeLinejoin="round">
                  <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
                </svg>
              </button>
            </div>

            <PincodeChecker />

            <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-ink/10 pt-6">
              <Badge label="Free insured shipping" icon={<><path d="M3 7h11v9H3z" /><path d="M14 10h4l3 3v3h-7" /><circle cx="7.5" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>} />
              <Badge label="30-day easy returns" icon={<><path d="M4 12a8 8 0 0 1 14-5.3L20 9" /><path d="M20 4v5h-5" /><path d="M20 12a8 8 0 0 1-14 5.3L4 15" /><path d="M4 20v-5h5" /></>} />
              <Badge label="Secure payments" icon={<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>} />
              <Badge label={isIdol ? 'Hallmark certificate' : 'Anti-tarnish finish'} icon={<><path d="M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6Z" /><path d="m9 12 2.2 2.2L15.5 10" /></>} />
            </ul>

            <div className="mt-10 border-t border-ink/15">
              <Accordion title="Description" open>{p.description}</Accordion>
              <Accordion title="Material & Care">
                <p><span className="text-ink">{p.material}.</span> {isIdol
                  ? `Weight ${opt.weight} g at ${sz} inch. Wipe with a soft dry cloth and use a silver polishing cloth occasionally to keep the shine.`
                  : 'Skin-friendly and anti-tarnish for everyday wear. To keep the plating bright, avoid perfume, water and harsh chemicals, and store in the pouch provided.'}</p>
              </Accordion>
              <Accordion title="Certificate">
                {isIdol
                  ? <p>Every {p.baseName} ships with a hallmark certificate stating its silver purity ({p.purity}), net weight ({opt.weight} g at {sz} inch) and a unique serial number, so you can verify exactly what you own.</p>
                  : <p>Each piece arrives with a Volta authenticity card that records the 18K gold plating, the anti-tarnish coating and care instructions. Keep it with your invoice for any future care or service.</p>}
              </Accordion>
              <Accordion title="Shipping">Free insured shipping across India in 3–5 working days. Easy 30-day returns on unworn pieces. {isIdol ? 'Idols are packed in protective foam and a wooden crate, with a hallmark certificate.' : 'Every order arrives in a Volta gift box.'}</Accordion>
            </div>
          </motion.div>
        </div>
      </div>

      <section className="mt-24 md:mt-32" aria-label="Complete the look">
        <div className="mx-auto max-w-[1380px] px-5 md:px-10 mb-8">
          <h2 className="font-display text-4xl md:text-6xl">Complete the <span className="accent text-gold">Look</span></h2>
        </div>
        <div tabIndex={0} role="region" aria-label="Complete the look. Use the left and right arrow keys to scroll." className="t-region flex gap-4 md:gap-6 overflow-x-auto snap-x no-scrollbar px-5 md:pl-[max(2.5rem,calc((100vw-1300px)/2))] md:pr-10 pb-2">
          {look.map((r) => <ProductCard key={r.id} p={r} className="w-[72vw] max-w-[320px] md:w-[320px] snap-start" />)}
        </div>
      </section>

      <section className="mt-16 md:mt-24 pb-24 md:pb-32" aria-label="You may also like">
        <div className="mx-auto max-w-[1380px] px-5 md:px-10 mb-8">
          <h2 className="font-display text-4xl md:text-6xl">You May <span className="accent text-gold">Also Like</span></h2>
        </div>
        <div tabIndex={0} role="region" aria-label="You may also like. Use the left and right arrow keys to scroll." className="t-region flex gap-4 md:gap-6 overflow-x-auto snap-x no-scrollbar px-5 md:pl-[max(2.5rem,calc((100vw-1300px)/2))] md:pr-10 pb-2">
          {related.map((r) => <ProductCard key={r.id} p={r} className="w-[72vw] max-w-[320px] md:w-[320px] snap-start" />)}
        </div>
      </section>

      {/* sticky mini add-to-bag bar */}
      <AnimatePresence>
        {showBar && (
          <motion.div
            key="mini-bar"
            role="region" aria-label="Quick add to bag"
            initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }}
            transition={{ duration: 0.5, ease }}
            className="fixed inset-x-0 bottom-0 z-[60] border-t border-ink/10 bg-ivory/90 backdrop-blur-xl shadow-[0_-12px_40px_-20px_rgba(20,18,16,0.35)]"
          >
            <div className="mx-auto flex max-w-[1380px] items-center gap-3 md:gap-5 px-5 md:px-10 py-3">
              <img src={gallery[0]} alt="" className="h-14 w-11 shrink-0 rounded-xl border border-ink/10 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg md:text-xl leading-tight">{title}</p>
                <p className="hidden truncate text-xs text-ink/55 sm:block">{isIdol ? `${p.purity} silver · ${sz} inch` : `${fin.n} · ${SIZES[p.category].label.replace(' (IN)', '')} ${sz}`}</p>
              </div>
              <p className="num text-2xl md:text-3xl">{inr(price * qty)}</p>
              <button onClick={add} className="shrink-0 rounded-full bg-ink px-6 md:px-8 py-3 text-sm tracking-wide text-ivory transition-colors hover:bg-gold">
                {added ? 'Added ✓' : 'Add to Bag'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}

export default function Product() {
  const { id } = useParams()
  const p = getProduct(id)
  if (!p) {
    return (
      <main className="min-h-[70vh] grid place-items-center bg-ivory pt-32 text-center px-5">
        <div>
          <h1 className="font-display text-5xl">Piece not found</h1>
          <Link to="/" className="mt-6 inline-block rounded-full bg-ink text-ivory px-8 py-3.5 text-sm">Back to Volta</Link>
        </div>
      </main>
    )
  }
  return <ProductView key={p.id} p={p} />
}
