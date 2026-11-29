import { useLayoutEffect, useRef, useEffect } from 'react'

/** Filter tablist with a single sliding underline (translateX + width). `collectionKey` changes snap instead of gliding. */
export default function FilterTabs({ filters, activeId, onSelect, collectionKey, label }) {
  const listRef = useRef(null)
  const lineRef = useRef(null)
  const tabRefs = useRef({})
  const prevKey = useRef(collectionKey)

  const place = (instant) => {
    const tab = tabRefs.current[activeId]
    const line = lineRef.current
    if (!tab || !line) return
    if (instant) line.style.transition = 'none'
    line.style.transform = `translateX(${tab.offsetLeft}px)`
    line.style.width = `${tab.offsetWidth}px`
    if (instant) { void line.offsetWidth; line.style.transition = '' }
  }

  useLayoutEffect(() => {
    const snap = prevKey.current !== collectionKey || !lineRef.current.style.width
    prevKey.current = collectionKey
    place(snap)
  })

  useEffect(() => {
    const re = () => place(true)
    window.addEventListener('resize', re)
    document.fonts?.ready.then(re)
    return () => window.removeEventListener('resize', re)
  })

  const idx = filters.findIndex((f) => f.id === activeId)
  const onKeyDown = (e) => {
    let next = null
    if (e.key === 'ArrowRight') next = (idx + 1) % filters.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + filters.length) % filters.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = filters.length - 1
    if (next === null) return
    e.preventDefault()
    onSelect(filters[next].id)
    tabRefs.current[filters[next].id]?.focus()
  }

  return (
    <div className="stabs" ref={listRef}>
      <div className="stabs__inner" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {filters.map((f) => (
          <button
            key={f.id} ref={(el) => (tabRefs.current[f.id] = el)} type="button" role="tab" className="stab"
            aria-selected={f.id === activeId} tabIndex={f.id === activeId ? 0 : -1} onClick={() => onSelect(f.id)}
          >{f.label}</button>
        ))}
        <span ref={lineRef} className="stabs__line" aria-hidden="true" />
      </div>
    </div>
  )
}
