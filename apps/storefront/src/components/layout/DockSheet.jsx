import { useEffect, useRef } from 'react'
import { getLenis } from '../../lenis.js'

/** Bottom sheet dialog: backdrop click / Escape / close button dismiss it; focus is trapped and returned to the opener. */
export default function DockSheet({ open, title, onClose, children }) {
  const panel = useRef(null)
  const opener = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    opener.current = document.activeElement
    const l = getLenis(); l?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusables = () => Array.from(panel.current.querySelectorAll('a[href], button:not([disabled]), input'))
    const t = setTimeout(() => (panel.current.querySelector('[data-autofocus]') || focusables()[0])?.focus(), 60)
    const onKey = (e) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab') return
      const f = focusables(); if (!f.length) return
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t); document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev; l?.start()
      opener.current?.focus?.()
    }
  }, [open, onClose])

  return (
    <div className={`dock-sheet${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <div className="dock-sheet__backdrop" onClick={onClose} />
      <div ref={panel} className="dock-sheet__panel" data-lenis-prevent role="dialog" aria-modal="true" aria-label={title} hidden={!open}>
        <div className="dock-sheet__head">
          <h2 className="dock-sheet__title">{title}</h2>
          <button type="button" className="dock-sheet__close" aria-label={`Close ${title}`} onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5 5 19" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
