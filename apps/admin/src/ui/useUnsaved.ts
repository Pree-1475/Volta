import { useEffect, useState } from 'react'

/** Warns before the tab closes, and gives screens a way to confirm before they discard edits. */
export function useUnsaved(value: unknown, active: boolean) {
  // Kept in state so the screen redraws once the starting point is taken; until then nothing counts as changed.
  const [start, setStart] = useState('')
  const now = JSON.stringify(value)
  useEffect(() => { setStart(active ? JSON.stringify(value) : '') }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = active && start !== '' && now !== start
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return { dirty, confirmLeave: () => !dirty || window.confirm('You have unsaved changes. Leave without saving?') }
}
