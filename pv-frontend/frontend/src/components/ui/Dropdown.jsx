import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EASE_OUT } from '../../motion/presets.js'

/** items: [{ key, label, icon?, onSelect, separatorBefore? }]; trigger: ({ open, triggerProps }) => element */
export default function Dropdown({ trigger, items, label = 'Menu' }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        rootRef.current?.querySelector('[aria-haspopup]')?.focus()
      }
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (open) rootRef.current?.querySelector('[role="menuitem"]')?.focus()
  }, [open])

  const onMenuKeyDown = (e) => {
    const nodes = [...rootRef.current.querySelectorAll('[role="menuitem"]')]
    const index = nodes.indexOf(document.activeElement)
    if (e.key === 'ArrowDown') { e.preventDefault(); nodes[(index + 1) % nodes.length]?.focus() }
    else if (e.key === 'ArrowUp') { e.preventDefault(); nodes[(index - 1 + nodes.length) % nodes.length]?.focus() }
  }

  return (
    <div className="pv-dropdown" ref={rootRef}>
      {trigger({
        open,
        triggerProps: {
          'aria-haspopup': 'menu',
          'aria-expanded': open,
          'aria-controls': open ? menuId : undefined,
          onClick: () => setOpen((o) => !o),
        },
      })}
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            className="pv-dropdown__menu"
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKeyDown}
            style={{ transformOrigin: 'top right' }}
            initial={{ opacity: 0, scale: 0.92, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } }}
            exit={{ opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.12 } }}
          >
            {items.map((item, i) => (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0, transition: { delay: 0.04 + i * 0.035, duration: 0.25, ease: EASE_OUT } }}
              >
                {item.separatorBefore && <div className="pv-dropdown__sep" role="separator" />}
                <button type="button" role="menuitem" className="pv-dropdown__item" onClick={() => { setOpen(false); item.onSelect() }}>
                  {item.icon}
                  {item.label}
                </button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
