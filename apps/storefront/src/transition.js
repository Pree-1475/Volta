// Shared state between the route curtain and the hero entrance.
let covered = false
const waiters = new Set()
// true while the curtain is covering the page; flushing waiters lets entrance animations start as it lifts
export const setCovered = (v) => { covered = v; if (!v) { waiters.forEach((f) => f()); waiters.clear() } }
export const whenOpen = (f) => {
  if (!covered) { f(); return () => {} }
  waiters.add(f)
  return () => waiters.delete(f)
}
