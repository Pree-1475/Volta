// Tiny "preloader finished" gate so the hero entrance can wait for it.
let ready = false
const cbs = new Set()
export const markReady = () => { if (ready) return; ready = true; cbs.forEach((f) => f()); cbs.clear() }
export const onReady = (f) => {
  if (ready) { f(); return () => {} }
  cbs.add(f)
  return () => cbs.delete(f)
}
