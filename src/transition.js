// Shared state between the route curtain, the shared-element transition and the hero entrance.
let covered = false
const waiters = new Set()
// true while the curtain is covering the page; flushing waiters lets entrance animations start as it lifts
export const setCovered = (v) => { covered = v; if (!v) { waiters.forEach((f) => f()); waiters.clear() } }
export const whenOpen = (f) => {
  if (!covered) { f(); return () => {} }
  waiters.add(f)
  return () => waiters.delete(f)
}
// a shared-element (card -> product image) navigation is its own transition, so it skips the curtain
let skip = false
export const skipNextCurtain = () => { skip = true }
export const consumeSkip = () => { const s = skip; skip = false; return s }
