import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { reducedNow } from '../hooks.js'

const items = ['18K Gold Plated', 'Anti-Tarnish', 'Pure Silver Idols', 'Handcrafted', 'Free Shipping']

function Row() {
  return (
    <div className="flex shrink-0 items-center">
      {[...items, ...items].map((t, i) => (
        <span key={i} className="flex items-center">
          <span className="px-8 font-display text-2xl md:text-3xl tracking-[0.08em] whitespace-nowrap">{t}</span>
          <span className="text-ink/60 text-lg">✦</span>
        </span>
      ))}
    </div>
  )
}

const BASE = 90 // px/s when idle

// Scroll-reactive: speeds up with scroll velocity, flips direction when scrolling up.
export default function Marquee() {
  const track = useRef()

  useEffect(() => {
    if (reducedNow()) return
    let x = 0
    let dir = 1          // smoothed direction (1 = left, -1 = right)
    let target = 1
    let vel = 0          // smoothed |scroll velocity| in px/s
    let lastY = window.scrollY
    let lastT = performance.now()
    let paused = false

    const onScroll = () => {
      const now = performance.now()
      const dy = window.scrollY - lastY
      const dt = Math.max(1, now - lastT) / 1000
      if (Math.abs(dy) > 0.5) {
        target = dy > 0 ? 1 : -1
        vel += (Math.min(Math.abs(dy) / dt, 6000) - vel) * 0.35
      }
      lastY = window.scrollY
      lastT = now
    }
    const tick = (_, delta) => {
      const dt = Math.min(delta, 50) / 1000
      vel *= Math.pow(0.04, dt)                    // ease the boost back to idle
      dir += (target - dir) * Math.min(1, dt * 6)  // smooth reversal
      if (paused || !track.current) return
      const speed = (BASE + Math.min(vel * 0.5, 1800)) * dir
      const w = track.current.scrollWidth / 2
      x -= speed * dt
      if (x <= -w) x += w
      if (x > 0) x -= w
      track.current.style.transform = `translate3d(${x}px,0,0)`
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    gsap.ticker.add(tick)
    const el = track.current
    const pause = () => (paused = true)
    const play = () => (paused = false)
    el.addEventListener('pointerenter', pause)
    el.addEventListener('pointerleave', play)
    return () => {
      window.removeEventListener('scroll', onScroll)
      gsap.ticker.remove(tick)
      el.removeEventListener('pointerenter', pause)
      el.removeEventListener('pointerleave', play)
    }
  }, [])

  return (
    <div className="relative overflow-hidden bg-gold text-ivory py-5 border-y border-ink/10">
      <div ref={track} className="flex w-max will-change-transform">
        <Row />
        <Row />
      </div>
    </div>
  )
}
