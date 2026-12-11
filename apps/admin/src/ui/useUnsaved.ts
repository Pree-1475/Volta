import { useEffect, useRef } from 'react'

/** Warns before the tab closes, and gives screens a way to confirm before they discard edits. */
export function useUnsaved(value: unknown, active: boolean) {
  const start = useRef('')
  const now = JSON.stringify(value)
  useEffect(() => { start.current = active ? JSON.stringify(value) : '' }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = active && now !== start.current
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return { dirty, confirmLeave: () => !dirty || window.confirm('You have unsaved changes. Leave without saving?') }
}
