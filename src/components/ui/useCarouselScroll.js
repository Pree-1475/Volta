import { useCallback, useEffect, useState } from 'react'

const EPS = 2 // px tolerance for fractional scroll positions

/**
 * Scroll state + controls for a horizontally scrollable element.
 * @param {React.RefObject<HTMLElement>} ref
 * @param {any[]} [deps] extra dependencies that trigger a re-measure
 * @returns {{canPrev:boolean, canNext:boolean, progress:number, visibleFraction:number, scrollPrev:()=>void, scrollNext:()=>void, stepSize:()=>number}}
 */
export function useCarouselScroll(ref, deps = []) {
  const [s, setS] = useState({ canPrev: false, canNext: false, progress: 0, visibleFraction: 1 })

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    let raf = 0
    const measure = () => {
      raf = 0
      const { scrollLeft, scrollWidth, clientWidth } = el // batched reads, no writes in this handler
      const max = Math.max(scrollWidth - clientWidth, 0)
      const next = {
        canPrev: scrollLeft > EPS,
        canNext: scrollLeft < max - EPS,
        progress: max > 0 ? Math.min(Math.max(scrollLeft / max, 0), 1) : 0,
        visibleFraction: scrollWidth > 0 ? Math.min(clientWidth / scrollWidth, 1) : 1,
      }
      setS((p) => (p.canPrev === next.canPrev && p.canNext === next.canNext && p.progress === next.progress && p.visibleFraction === next.visibleFraction ? p : next))
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure) }
    measure()
    el.addEventListener('scroll', schedule, { passive: true })
    const ro = new ResizeObserver(schedule)
    ro.observe(el)
    Array.from(el.children).forEach((c) => ro.observe(c))
    return () => { el.removeEventListener('scroll', schedule); ro.disconnect(); if (raf) cancelAnimationFrame(raf) }
  // `deps` lets a caller force a re-measure when the items change (e.g. after filtering)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ...deps])

  /** One card width plus gap, or a full visible page when only ~2 cards are visible (mobile). */
  const stepSize = useCallback(() => {
    const el = ref.current
    if (!el) return 0
    const first = el.querySelector('li')
    if (!first) return el.clientWidth
    const gap = parseFloat(getComputedStyle(el.firstElementChild || el).columnGap) || 0
    const card = first.getBoundingClientRect().width + gap
    return window.matchMedia('(min-width: 768px)').matches ? card : Math.max(card, Math.floor(el.clientWidth / card) * card)
  }, [ref])

  const by = useCallback((dir) => ref.current?.scrollBy({ left: dir * stepSize(), behavior: 'smooth' }), [ref, stepSize])
  return { ...s, scrollPrev: useCallback(() => by(-1), [by]), scrollNext: useCallback(() => by(1), [by]), stepSize }
}
