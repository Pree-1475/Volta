import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePrefersReduced } from '../../hooks.js'
import './AnnouncementBar.css'

const Diamond = () => (
  <svg className="announce__gem" width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M5 0 10 5 5 10 0 5Z" fill="currentColor" /></svg>
)

/** Slim top bar: messages roll up one at a time, with a slow gold shimmer. Pauses on hover/focus and when the tab is hidden. */
export default function AnnouncementBar({ messages, intervalMs = 4000 }) {
  const reduced = usePrefersReduced()
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (reduced || paused || messages.length < 2) return undefined
    const t = setInterval(() => { if (!document.hidden) setActive((a) => (a + 1) % messages.length) }, intervalMs)
    return () => clearInterval(t)
  }, [reduced, paused, messages.length, intervalMs])

  return (
    <div
      className="announce" role="region" aria-label="Announcements"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    >
      <Diamond />
      <div className="announce__stage">
        {messages.map((m, i) => {
          const state = i === active ? 'is-active' : i === (active - 1 + messages.length) % messages.length ? 'is-leaving' : ''
          const inner = m.href ? <Link to={m.href} tabIndex={i === active ? 0 : -1}>{m.text}</Link> : m.text
          return <p key={m.id} className={`announce__msg ${state}`} aria-hidden={i === active ? undefined : true}>{inner}</p>
        })}
      </div>
      <Diamond />
    </div>
  )
}
