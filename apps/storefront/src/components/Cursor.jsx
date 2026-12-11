import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useMedia, reducedNow } from '../hooks.js'

// Black dot + lagging gold ring. Grows over links/buttons, says "View" over [data-cursor="view"].
export default function Cursor() {
  const fine = useMedia('(hover: hover) and (pointer: fine)')
  const dot = useRef()
  const ring = useRef()
  const label = useRef()

  useEffect(() => {
    if (!fine) return
    const html = document.documentElement
    html.classList.add('has-cursor')
    gsap.set([dot.current, ring.current], { xPercent: -50, yPercent: -50, autoAlpha: 0 })
    const lag = reducedNow() ? 0 : 0.5
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.05, ease: 'none' })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.05, ease: 'none' })
    const rx = gsap.quickTo(ring.current, 'x', { duration: lag, ease: 'power3.out' })
    const ry = gsap.quickTo(ring.current, 'y', { duration: lag, ease: 'power3.out' })

    let shown = false
    const move = (e) => {
      if (e.pointerType === 'touch') return
      if (!shown) {
        shown = true
        gsap.set([dot.current, ring.current], { x: e.clientX, y: e.clientY })
        gsap.to([dot.current, ring.current], { autoAlpha: 1, duration: 0.3 })
      }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY)
    }

    const mode = (t) => {
      if (!(t instanceof Element)) return 'idle'
      if (t.closest('input,textarea,select')) return 'text'
      if (t.closest('button,[role="button"]')) return 'link'
      if (t.closest('[data-cursor="view"]')) return 'view'
      if (t.closest('a,label,summary')) return 'link'
      return 'idle'
    }
    const apply = {
      idle: () => { gsap.to(ring.current, { width: 36, height: 36, backgroundColor: 'rgba(250,246,239,0)', autoAlpha: 1, duration: 0.35, ease: 'power3.out' }); gsap.to(dot.current, { scale: 1, autoAlpha: 1, duration: 0.25 }); gsap.to(label.current, { autoAlpha: 0, duration: 0.15 }) },
      link: () => { gsap.to(ring.current, { width: 64, height: 64, backgroundColor: 'rgba(184,146,90,0.12)', autoAlpha: 1, duration: 0.35, ease: 'power3.out' }); gsap.to(dot.current, { scale: 0.6, autoAlpha: 1, duration: 0.25 }); gsap.to(label.current, { autoAlpha: 0, duration: 0.15 }) },
      view: () => { gsap.to(ring.current, { width: 92, height: 92, backgroundColor: 'rgba(250,246,239,0.86)', autoAlpha: 1, duration: 0.4, ease: 'power3.out' }); gsap.to(dot.current, { scale: 0, duration: 0.2 }); gsap.to(label.current, { autoAlpha: 1, duration: 0.25, delay: 0.1 }) },
      text: () => { gsap.to([ring.current, dot.current], { autoAlpha: 0, duration: 0.2 }) },
    }
    let current = ''
    // clear pending/in-flight state tweens (not the x/y followers) so a quick move never leaves a stale label
    const reset = () => {
      gsap.killTweensOf(label.current)
      gsap.killTweensOf(dot.current, 'scale,autoAlpha,opacity,visibility')
      gsap.killTweensOf(ring.current, 'width,height,backgroundColor,autoAlpha,opacity,visibility')
    }
    const over = (e) => { const m = mode(e.target); if (m !== current) { current = m; reset(); apply[m]() } }
    const leave = () => { shown = false; gsap.to([dot.current, ring.current], { autoAlpha: 0, duration: 0.2 }) }
    const down = () => gsap.to(ring.current, { scale: 0.88, duration: 0.15 })
    const up = () => gsap.to(ring.current, { scale: 1, duration: 0.3, ease: 'back.out(2)' })

    window.addEventListener('pointermove', move)
    document.addEventListener('pointerover', over)
    document.documentElement.addEventListener('mouseleave', leave)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    return () => {
      html.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerover', over)
      document.documentElement.removeEventListener('mouseleave', leave)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
    }
  }, [fine])

  if (!fine) return null
  return (
    <>
      <div ref={ring} className="pointer-events-none fixed left-0 top-0 z-[120] grid place-items-center rounded-full border border-gold backdrop-blur-[2px]" style={{ width: 36, height: 36 }} aria-hidden>
        <span ref={label} className="text-[11px] tracking-[0.2em] uppercase text-ink opacity-0">View</span>
      </div>
      <div ref={dot} className="pointer-events-none fixed left-0 top-0 z-[121] h-[6px] w-[6px] rounded-full bg-ink ring-1 ring-ivory/70" aria-hidden />
    </>
  )
}
