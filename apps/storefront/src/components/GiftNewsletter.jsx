import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import Reveal from './Reveal.jsx'
import Magnetic from './Magnetic.jsx'
import Img from './Img.jsx'
import { reducedNow } from '../hooks.js'
import { images } from '../images.js'

// One split block: Gift Guide (left) + newsletter in a deep-ink panel (right). Carries id="contact" for the navbar link.
export default function GiftNewsletter() {
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  const box = useRef()
  const btn = useRef()
  const tick = useRef()
  const msg = useRef()

  const submit = (e) => {
    e.preventDefault()
    if (done) return
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      if (!reducedNow()) gsap.fromTo(box.current, { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.25)' })
      return
    }
    setDone(true)
    const b = btn.current
    if (reducedNow()) {
      gsap.set(b, { width: 48, minWidth: 48, paddingLeft: 0, paddingRight: 0 })
      gsap.set(b.querySelector('.lbl'), { opacity: 0 })
      gsap.set(tick.current, { strokeDashoffset: 0 })
      gsap.set(msg.current, { opacity: 1 })
      return
    }
    // button morphs into a circle, then a checkmark draws itself
    gsap.set(b, { width: b.offsetWidth })
    gsap.timeline()
      .to(b.querySelector('.lbl'), { opacity: 0, duration: 0.15 })
      .to(b, { width: 48, minWidth: 48, paddingLeft: 0, paddingRight: 0, duration: 0.6, ease: 'expo.inOut' }, '<0.05')
      .fromTo(tick.current, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' }, '-=0.1')
      .fromTo(b, { scale: 1 }, { scale: 1.14, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }, '<')
      .fromTo(msg.current, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, '<0.15')
  }

  return (
    <section id="contact" className="px-5 md:px-10 pb-24 md:pb-36 bg-ivory">
      <div className="mx-auto max-w-[1380px] grid grid-cols-1 overflow-hidden rounded-[32px] md:rounded-[44px] border border-ink/15 md:grid-cols-2">
        {/* gift guide */}
        <div className="flex flex-col bg-cream p-6 md:p-10 lg:p-12">
          <div className="relative overflow-hidden rounded-[24px] aspect-[16/10] bg-sand">
            <Img src={images.gift} alt="A pearl necklace resting in a red gift box" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute left-4 top-4 rounded-full bg-ivory/90 px-3.5 py-1.5 text-[10px] tracking-[0.2em] uppercase text-ink backdrop-blur">Gift-ready packaging</span>
          </div>
          <p className="mt-8 text-[11px] tracking-[0.3em] uppercase text-gold">The Perfect Gift</p>
          <Reveal className="mt-4 font-display text-5xl md:text-6xl leading-[0.98]">
            Gift <span className="accent text-gold">Guide</span>
          </Reveal>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink/70">
            Not sure what to pick? From gold plated pieces for her to a silver idol for a housewarming, we have curated gifts for every occasion and budget, each arriving in a Volta gift box.
          </p>
          <Link to="/#jewelry" className="group mt-7 inline-flex w-fit items-center gap-3 border-b border-ink pb-1 text-sm tracking-[0.15em] uppercase transition-colors hover:border-gold hover:text-gold">
            Explore Gift Guide <span className="transition-transform duration-300 group-hover:translate-x-1.5">→</span>
          </Link>
        </div>

        {/* newsletter */}
        <div className="flex flex-col justify-center bg-ink p-8 text-ivory md:p-10 lg:p-14">
          <p className="text-[11px] tracking-[0.3em] uppercase text-gold">Newsletter</p>
          <Reveal className="mt-4 font-display text-5xl md:text-6xl leading-[0.98] text-ivory">
            Join Our <span className="accent text-gold">Community</span>
          </Reveal>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ivory/60">
            New collections, festive offers and stories from the workshop. Once a month, never more.
          </p>
          <form onSubmit={submit} noValidate className="mt-9">
            <div ref={box} className="flex items-center gap-2 rounded-full border border-ivory/20 bg-ivory/[0.07] p-2 transition-shadow focus-within:ring-2 focus-within:ring-gold">
              <input
                type="email" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={done}
                placeholder="Your email" aria-label="Email address"
                className="min-w-0 flex-1 bg-transparent px-5 py-3 text-[15px] text-ivory outline-none placeholder:text-ivory/40"
              />
              <Magnetic>
                <button
                  ref={btn} type="submit" aria-label={done ? 'Subscribed' : 'Subscribe'}
                  className="relative grid h-12 min-w-[130px] shrink-0 place-items-center overflow-hidden rounded-full bg-gold px-7 text-sm tracking-wide text-ivory transition-colors duration-300 hover:bg-ivory hover:text-ink"
                >
                  <span className="lbl">Subscribe</span>
                  <svg className="absolute inset-0 m-auto" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path ref={tick} d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
                  </svg>
                </button>
              </Magnetic>
            </div>
            <p ref={msg} className="mt-4 font-display text-2xl text-gold opacity-0" role="status">
              {done ? 'Thank you — welcome to Volta.' : ''}
            </p>
            {!done && <p className="mt-4 text-xs text-ivory/40">No spam. Unsubscribe anytime.</p>}
          </form>
        </div>
      </div>
    </section>
  )
}
