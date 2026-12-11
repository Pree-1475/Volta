import { useCallback, useEffect, useRef, useState } from 'react'
import HeroPanel from './HeroPanel.jsx'
import HeroIndicator from './HeroIndicator.jsx'
import { useMedia, usePrefersReduced } from '../../../hooks.js'
import { useSite } from '../../../api/SiteContext.jsx'
import './Hero.css'

/** Three-panel hero. `panels` come from data/home/hero.js. */
export default function Hero({ panels }) {
  const { site } = useSite()
  const brand = site?.settings?.brand || {}
  const root = useRef(null)
  const track = useRef(null)
  const reduced = usePrefersReduced()
  const isMobile = useMedia('(max-width: 767px)')
  const [slide, setSlide] = useState(0)
  const [panelIdx, setPanelIdx] = useState(0)
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(() => typeof document === 'undefined' || !document.hidden)
  const playing = inView && tabVisible

  const slideCount = Math.max(1, ...panels.map((p) => (p.media.type === 'images' ? p.media.images.length : 1)))
  const interval = Math.min(...panels.filter((p) => p.media.type === 'images').map((p) => p.media.intervalMs ?? 5500), 5500)

  // pause when off-screen or tab hidden
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.1 })
    io.observe(root.current)
    const onVis = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis) }
  }, [])

  // advance the image sequence on a timer (desktop/tablet)
  const [tick, setTick] = useState(0) // restarts the timer after a manual selection
  useEffect(() => {
    if (reduced || !playing || slideCount < 2 || isMobile) return undefined
    const t = setInterval(() => setSlide((s) => (s + 1) % slideCount), interval)
    return () => clearInterval(t)
  }, [reduced, playing, slideCount, isMobile, interval, tick])

  // mobile: indicator follows the snapped panel
  useEffect(() => {
    const el = track.current
    if (!isMobile || !el) return undefined
    let raf = 0
    const read = () => {
      raf = 0
      const max = el.scrollWidth - el.clientWidth
      if (max > 0 && el.scrollLeft >= max - 2) return setPanelIdx(panels.length - 1)
      const w = el.firstElementChild?.getBoundingClientRect().width || 1
      setPanelIdx(Math.min(panels.length - 1, Math.round(el.scrollLeft / w)))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read) }
    read()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => { el.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf) }
  }, [isMobile, panels.length])

  const select = useCallback((i) => {
    if (isMobile) {
      const el = track.current
      const target = el?.children[i]
      if (el && target) el.scrollTo({ left: target.offsetLeft, behavior: reduced ? 'auto' : 'smooth' })
    } else {
      setSlide(i)
      setTick((t) => t + 1)
    }
  }, [isMobile, reduced])

  const showIndicator = isMobile ? panels.length > 1 : slideCount > 1 && !reduced
  const count = isMobile ? panels.length : slideCount

  return (
    <section ref={root} className="hero" aria-label="Featured categories">
      <h1 className="sr-only">{[brand.name, brand.tagline].filter(Boolean).join(': ')}</h1>
      <div ref={track} className="hero__track">
        {panels.map((p, i) => (
          <HeroPanel key={p.id} panel={p} slide={slide} playing={playing} reducedMotion={reduced} priority={i === 0} />
        ))}
      </div>
      {showIndicator && <HeroIndicator count={count} active={isMobile ? panelIdx : slide % count} onSelect={select} />}
    </section>
  )
}
