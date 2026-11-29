import { useRef } from 'react'
import { gsap } from 'gsap'
import { reducedNow } from '../hooks.js'
import Img from './Img.jsx'

export default function TiltCard({ src, label, sub, className = '', aspect = 'aspect-[4/5]' }) {
  const ref = useRef()

  const move = (e) => {
    if (reducedNow()) return
    const r = ref.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    gsap.to(ref.current, { rotateY: px * 18, rotateX: -py * 18, scale: 1.04, duration: 0.5, ease: 'power3.out' })
  }
  const leave = () => gsap.to(ref.current, { rotateX: 0, rotateY: 0, scale: 1, duration: 0.8, ease: 'elastic.out(1,0.5)' })

  return (
    <div className={`[perspective:900px] ${className}`}>
      <div
        ref={ref}
        onMouseMove={move}
        onMouseLeave={leave}
        className="tilt-card group relative overflow-hidden rounded-[22px] border border-ink/10 bg-cream shadow-[0_20px_40px_-20px_rgba(20,18,16,0.35)] [transform-style:preserve-3d] will-change-transform"
      >
        <div className={`relative w-full ${aspect}`}>
          <Img src={src} alt={label} className="absolute inset-0 h-full w-full object-cover group-hover:scale-110" />
        </div>
        <div className="absolute inset-x-2 bottom-2 rounded-2xl bg-ivory/80 backdrop-blur-md px-3 py-2 [transform:translateZ(30px)]">
          <p className="font-display text-base leading-tight">{label}</p>
          <p className="text-[11px] tracking-[0.15em] uppercase text-gold">{sub}</p>
        </div>
      </div>
    </div>
  )
}
