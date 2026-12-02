import { useCallback, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, TriangleAlert, XCircle, X } from 'lucide-react'
import { ToastContext } from './contexts.js'

const ICONS = { success: CheckCircle2, error: XCircle, warning: TriangleAlert, info: Info }

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])
  const push = useCallback((type, message, { duration = 5000 } = {}) => {
    const id = ++idRef.current
    setToasts((list) => [...list, { id, type, message, duration }])
    if (duration > 0) setTimeout(() => dismiss(id), duration)
    return id
  }, [dismiss])

  const api = useMemo(() => ({
    success: (m, o) => push('success', m, o),
    error: (m, o) => push('error', m, o),
    warning: (m, o) => push('warning', m, o),
    info: (m, o) => push('info', m, o),
    dismiss,
  }), [push, dismiss])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pv-toasts" role="region" aria-label="Notifications" aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
          {toasts.map((t) => {
            const Icon = ICONS[t.type]
            return (
              <motion.div
                key={t.id}
                layout
                className={`pv-toast pv-toast--${t.type}`}
                role={t.type === 'error' ? 'alert' : 'status'}
                initial={{ opacity: 0, x: 80, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 80, scale: 0.9, transition: { duration: 0.2 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              >
                <motion.span
                  className="pv-toast__icon"
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 16, delay: 0.1 }}
                >
                  <Icon size={18} aria-hidden="true" />
                </motion.span>
                <span className="pv-toast__msg">{t.message}</span>
                <button type="button" className="pv-icon-btn" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}>
                  <X size={16} aria-hidden="true" />
                </button>
                {t.duration > 0 && <span className="pv-toast__bar" style={{ animationDuration: `${t.duration}ms` }} aria-hidden="true" />}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
