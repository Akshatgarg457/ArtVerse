import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function Dialog({ open, onClose, title, description, children, footer }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const handler = (e) => { if (e.target === el) onClose?.() }
    el.addEventListener('click', handler)
    el.addEventListener('cancel', onClose ?? (() => {}))
    return () => {
      el.removeEventListener('click', handler)
      el.removeEventListener('cancel', onClose ?? (() => {}))
    }
  }, [onClose])

  return (
    <dialog ref={ref} className="pv-dialog" aria-labelledby={title ? 'dlg-title' : undefined} aria-describedby={description ? 'dlg-desc' : undefined}>
      <div className="pv-dialog__header">
        {title && <h2 id="dlg-title" className="pv-dialog__title">{title}</h2>}
        {onClose && <button type="button" className="pv-icon-btn" aria-label="Close" onClick={onClose}><X size={18} aria-hidden="true" /></button>}
      </div>
      {description && <p id="dlg-desc" className="pv-muted" style={{ margin: '0 0 var(--space-4)' }}>{description}</p>}
      <div className="pv-dialog__body">{children}</div>
      {footer && <div className="pv-dialog__footer pv-row" style={{ justifyContent: 'flex-end' }}>{footer}</div>}
    </dialog>
  )
}
