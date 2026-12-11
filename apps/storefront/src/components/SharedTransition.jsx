import { createContext, useCallback, useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getLenis } from '../lenis.js'
import { skipNextCurtain } from '../transition.js'

// Shared-element transition: a product card's image expands into the product page's main image.
//
// The home page is scrolled (and sections are pinned) when a card is clicked, so the card itself can't be the
// layoutId source: its page position changes the moment we scroll to the top. Instead we drop a fixed "ghost"
// of the image exactly over the card (viewport coordinates), then — in ONE commit — reset the scroll, remove
// the ghost and mount the product page. Framer Motion sees the same layoutId disappear and appear and animates
// the new main image from the ghost's box.
const Ctx = createContext(null)
export const useSharedNav = () => useContext(Ctx)
export const sharedLayoutId = (id) => `product-image-${id}`

export function SharedTransition({ children }) {
  const navigate = useNavigate()
  const [ghost, setGhost] = useState(null)

  const go = useCallback((to, g) => {
    setGhost(g) // 1) mount the ghost over the card
    // 2) once it has painted: reset scroll, drop the ghost and navigate in a single commit.
    //    The timer is a fallback so a paused rAF (background tab) can never leave the click hanging.
    let done = false
    const run = () => {
      if (done) return
      done = true
      const l = getLenis()
      if (l) l.scrollTo(0, { immediate: true })
      else window.scrollTo(0, 0)
      setGhost(null)
      skipNextCurtain()
      navigate(to)
    }
    requestAnimationFrame(() => requestAnimationFrame(run))
    setTimeout(run, 150)
  }, [navigate])

  return (
    <Ctx.Provider value={{ go }}>
      {children}
      {ghost && (
        <motion.div
          layoutId={sharedLayoutId(ghost.id)}
          aria-hidden
          style={{
            position: 'fixed', zIndex: 90, pointerEvents: 'none', overflow: 'hidden',
            left: ghost.rect.left, top: ghost.rect.top, width: ghost.rect.width, height: ghost.rect.height,
            borderRadius: ghost.radius,
          }}
        >
          <img src={ghost.src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </motion.div>
      )}
    </Ctx.Provider>
  )
}
