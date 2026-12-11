import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import { getLenis } from '../lenis.js'
import { reducedNow } from '../hooks.js'
import { brandName } from '../lib/brand.js'
import { setCovered } from '../transition.js'

const BRAND = brandName()

// Ivory curtain with the logo, wiped between pages (home <-> product). Scroll always resets to the top.
export default function RouteCurtain() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const root = useRef()
  const busy = useRef(false)
  const pending = useRef(false) // a navigation we started ourselves
  const last = useRef(pathname)

  const resetScroll = () => {
    const l = getLenis()
    if (l) l.scrollTo(0, { immediate: true })
    else window.scrollTo(0, 0)
  }

  const cover = (onCovered) => {
    busy.current = true
    setCovered(true)
    const el = root.current
    gsap.set(el, { display: 'block', yPercent: 100 })
    gsap.set('.rc-logo', { opacity: 0, y: 14 })
    gsap.timeline({ onComplete: onCovered })
      .to(el, { yPercent: 0, duration: 0.6, ease: 'expo.inOut' })
      .to('.rc-logo', { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }, '-=0.25')
  }

  const reveal = () => {
    const el = root.current
    gsap.timeline({ onComplete: () => { gsap.set(el, { display: 'none' }); busy.current = false } })
      .to('.rc-logo', { opacity: 0, y: -10, duration: 0.25, ease: 'power2.in' })
      .add(() => setCovered(false), '-=0.05') // page entrance animations start as the curtain lifts
      .to(el, { yPercent: -100, duration: 0.7, ease: 'expo.inOut' }, '<')
  }

  // 1) clicks on internal links to another page: cover first, then navigate underneath the curtain
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null
      if (!a || a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-no-curtain')) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return
      if (busy.current) { e.preventDefault(); return }
      if (reducedNow()) return
      e.preventDefault()
      cover(() => {
        resetScroll()
        pending.current = true
        navigate(url.pathname + url.search + url.hash)
        setTimeout(() => { if (pending.current) { pending.current = false; reveal() } }, 1200) // safety net
      })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [navigate])

  // 2) the route actually changed
  useLayoutEffect(() => {
    if (pathname === last.current) return
    last.current = pathname
    if (pending.current) {
      pending.current = false
      requestAnimationFrame(() => requestAnimationFrame(reveal))
      setTimeout(() => busy.current && root.current.style.display !== 'none' && reveal(), 800)
    } else if (!reducedNow()) {
      // back/forward or any other navigation: cover instantly (before paint) and lift
      busy.current = true
      setCovered(true)
      gsap.set(root.current, { display: 'block', yPercent: 0 })
      gsap.set('.rc-logo', { opacity: 1, y: 0 })
      setTimeout(reveal, 250)
    }
  }, [pathname])

  return (
    <div ref={root} aria-hidden className="fixed inset-0 z-[95] hidden bg-ivory" style={{ display: 'none' }}>
      <div className="rc-logo absolute inset-0 grid place-items-center">
        <div className="flex items-center gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-full border border-gold font-display text-2xl text-gold">{BRAND.charAt(0)}</span>
          <span className="font-display text-3xl tracking-[0.2em] md:text-4xl">{BRAND.toUpperCase()}</span>
        </div>
      </div>
    </div>
  )
}
