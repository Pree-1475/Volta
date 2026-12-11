import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reducedNow } from '../hooks.js'

gsap.registerPlugin(ScrollTrigger)

// Masked slide-up reveal for headings. Children may include styled spans.
export default function Reveal({ as: Tag = 'h2', className = '', delay = 0, children }) {
  const ref = useRef()
  useLayoutEffect(() => {
    if (reducedNow()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ref.current.querySelector('.reveal-inner'),
        { yPercent: 115, rotate: 3 },
        {
          yPercent: 0, rotate: 0, duration: 1.1, delay, ease: 'power4.out',
          scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true },
        }
      )
    }, ref)
    return () => ctx.revert()
  }, [delay])
  return (
    <Tag ref={ref} className={className}>
      <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
        <span className="reveal-inner block will-change-transform">{children}</span>
      </span>
    </Tag>
  )
}
