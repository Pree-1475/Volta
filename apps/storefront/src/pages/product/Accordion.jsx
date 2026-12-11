import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const ease = [0.22, 1, 0.36, 1]

export default function Accordion({ title, children, open: initial = false }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className="border-b border-ink/15">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full flex items-center justify-between py-5 text-left">
        <span className="font-display text-2xl">{title}</span>
        <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.4, ease }} className="text-2xl leading-none text-gold" aria-hidden="true">+</motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="content" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease }} style={{ overflow: 'hidden' }}>
            <div className="pb-5 text-[15px] leading-relaxed text-ink/70">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
