import { Children, cloneElement, useRef } from 'react'
import { gsap } from 'gsap'
import { reducedNow } from '../hooks.js'

// Wrap a single element (button / link): it drifts toward the cursor.
// Uses the CSS `translate` property via variables so it never fights the element's own transforms.
export default function Magnetic({ children, strength = 0.3 }) {
  const el = useRef()
  const child = Children.only(children)

  const setRef = (node) => {
    el.current = node
    const r = child.ref
    if (typeof r === 'function') r(node)
    else if (r) r.current = node
  }
  const move = (e) => {
    child.props.onPointerMove?.(e)
    if (e.pointerType === 'touch' || reducedNow() || !el.current) return
    const b = el.current.getBoundingClientRect()
    const x = (e.clientX - (b.left + b.width / 2)) * strength
    const y = (e.clientY - (b.top + b.height / 2)) * strength
    gsap.to(el.current, { '--mx': `${x}px`, '--my': `${y}px`, duration: 0.4, ease: 'power3.out', overwrite: 'auto' })
  }
  const leave = (e) => {
    child.props.onPointerLeave?.(e)
    if (!el.current) return
    gsap.to(el.current, { '--mx': '0px', '--my': '0px', duration: 0.9, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' })
  }

  return cloneElement(child, {
    ref: setRef,
    onPointerMove: move,
    onPointerLeave: leave,
    style: { ...child.props.style, translate: 'var(--mx, 0px) var(--my, 0px)' },
  })
}
