import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { EASE_IN_OUT, EASE_OUT } from './presets.js'

const KEY = 'pv.intro'
const WORD = 'ProductVerse'.split('')

function alreadySeen() {
  try { return window.sessionStorage.getItem(KEY) === '1' } catch { return false }
}

/** One-time curtain intro for each browser session. */
export default function IntroSplash() {
  const reduce = useReducedMotion()
  const [show, setShow] = useState(() => !alreadySeen())

  useEffect(() => {
    if (!show) return undefined
    try { window.sessionStorage.setItem(KEY, '1') } catch { /* storage unavailable */ }
    const timer = setTimeout(() => setShow(false), 1700)
    return () => clearTimeout(timer)
  }, [show])

  if (reduce) return null

  return (
    <AnimatePresence>
      {show && (
        <motion.div className="pv-splash" aria-hidden="true" exit={{ y: '-100%' }} transition={{ duration: 0.9, ease: EASE_IN_OUT }}>
          <div className="pv-splash__inner">
            <motion.svg
              width="76" height="76" viewBox="0 0 64 64"
              initial={{ scale: 0, rotate: -140 }} animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 150, damping: 14 }}
            >
              <rect width="64" height="64" rx="16" fill="#56c6b8" />
              <path d="M20 18h14a10 10 0 0 1 0 20H28v8h-8z M28 25v6h6a3 3 0 0 0 0-6z" fill="#fff" fillRule="evenodd" />
              <motion.circle cx="46" cy="46" r="5" fill="#F59E0B" initial={{ scale: 0 }} animate={{ scale: [0, 1.8, 1] }} transition={{ delay: 0.55, duration: 0.55 }} />
            </motion.svg>
            <div className="pv-splash__word">
              {WORD.map((ch, i) => (
                <motion.span key={i} initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35 + i * 0.045, duration: 0.55, ease: EASE_OUT }}>{ch}</motion.span>
              ))}
            </div>
            <div className="pv-splash__bar"><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.15, duration: 1.2, ease: 'easeInOut' }} /></div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
