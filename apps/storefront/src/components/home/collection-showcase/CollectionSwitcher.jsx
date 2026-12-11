import { useRef } from 'react'
import SwitcherCard from './SwitcherCard.jsx'

/** Vertical (desktop) / horizontal (tablet, mobile) tablist with roving tabindex and arrow-key navigation. */
export default function CollectionSwitcher({ collections, activeId, onSelect, panelId }) {
  const refs = useRef([])
  const idx = collections.findIndex((c) => c.id === activeId)
  const onKeyDown = (e) => {
    const n = collections.length
    let next = null
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (idx + 1) % n
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (idx - 1 + n) % n
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = n - 1
    if (next === null) return
    e.preventDefault()
    onSelect(collections[next].id)
    refs.current[next]?.focus()
  }
  return (
    <div className="switcher" role="tablist" aria-label="Collection" aria-orientation="vertical">
      {collections.map((c, i) => (
        <SwitcherCard
          key={c.id} collection={c} selected={c.id === activeId} tabIndex={c.id === activeId ? 0 : -1}
          onSelect={() => onSelect(c.id)} onKeyDown={onKeyDown} buttonRef={(el) => (refs.current[i] = el)} panelId={panelId}
        />
      ))}
    </div>
  )
}
