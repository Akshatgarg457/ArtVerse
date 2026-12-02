import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useOutlet } from 'react-router-dom'
import { EASE_OUT } from './presets.js'

/** Renders the matched child route with a leave/enter transition. Use it instead of <Outlet />. */
export default function PageTransition({ children }) {
  const outlet = useOutlet()
  const { pathname } = useLocation()
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo({ top: 0 })}>
      <motion.div
        key={pathname}
        className="pv-route"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } }}
        exit={{ opacity: 0, y: -10, transition: { duration: 0.18, ease: 'easeIn' } }}
      >
        {children ?? outlet}
      </motion.div>
    </AnimatePresence>
  )
}
