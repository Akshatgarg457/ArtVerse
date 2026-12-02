/**
 * ReviewDialog
 *
 * Shown when the user clicks "Finish and review" in StudioWorkspace.
 * Renders front + back previews (from live canvas), confirms name,
 * then either saves or adds to cart.
 */
import { useEffect, useState } from 'react'
import { ShoppingCart, Save }  from 'lucide-react'
import Dialog                  from '../../components/ui/Dialog.jsx'
import { Button }              from '../../components/ui/Button.jsx'
import Spinner                 from '../../components/ui/Spinner.jsx'
import { renderJsonToDataUrl } from './renderArtwork.js'

export default function ReviewDialog({ open, onClose, name, meta, category, getSides, onAddToCart, busy }) {
  const [previews, setPreviews] = useState({ front: null, back: null })
  const [loading,  setLoading]  = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    const sides = getSides?.() ?? {}
    const area  = category?.printArea ?? { w: 600, h: 660 }
    const dims  = { width: area.w, height: area.h, multiplier: 1 }
    Promise.all([
      renderJsonToDataUrl(sides.front, dims).catch(() => null),
      renderJsonToDataUrl(sides.back,  dims).catch(() => null),
    ]).then(([front, back]) => {
      setPreviews({ front, back })
      setLoading(false)
    })
  }, [open, getSides, category])

  return (
    <Dialog open={open} onClose={onClose} title="Review your design"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="secondary" leftIcon={<Save size={14} />} disabled={busy} onClick={() => { onClose(); }}>
            Save draft
          </Button>
          <Button leftIcon={<ShoppingCart size={14} />} loading={busy} onClick={onAddToCart}>
            Add to cart
          </Button>
        </>
      }
    >
      <div>
        {/* Design name */}
        <p style={{ fontWeight: 700, marginBottom: 'var(--space-2)' }}>{name || 'Untitled design'}</p>
        <p className="pv-muted" style={{ marginBottom: 'var(--space-4)' }}>
          {meta?.productName ?? category?.label ?? 'Custom product'}
          {meta?.variantLabel ? ` · ${meta.variantLabel}` : ''}
          {meta?.productColor ? ` · ${meta.productColor}` : ''}
        </p>

        {/* Previews */}
        {loading ? (
          <div className="pv-state" style={{ padding: 'var(--space-5)' }}>
            <Spinner size={24} /> <span className="pv-muted">Rendering preview…</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: previews.back ? '1fr 1fr' : '1fr', gap: 'var(--space-4)' }}>
            {previews.front && (
              <div>
                <p className="pv-muted" style={{ marginBottom: 'var(--space-2)', fontSize: 'var(--fs-xs)', textAlign: 'center' }}>Front</p>
                <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: 'var(--surface-2)' }}>
                  <img src={previews.front} alt="Front preview" style={{ width: '100%', display: 'block', objectFit: 'contain' }} />
                </div>
              </div>
            )}
            {previews.back && (
              <div>
                <p className="pv-muted" style={{ marginBottom: 'var(--space-2)', fontSize: 'var(--fs-xs)', textAlign: 'center' }}>Back</p>
                <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: 'var(--surface-2)' }}>
                  <img src={previews.back} alt="Back preview" style={{ width: '100%', display: 'block', objectFit: 'contain' }} />
                </div>
              </div>
            )}
            {!previews.front && !previews.back && (
              <p className="pv-muted" style={{ textAlign: 'center', padding: 'var(--space-5)' }}>
                No artwork has been added yet. You can still save the design.
              </p>
            )}
          </div>
        )}

        {/* Cart warning when no product is tied */}
        {!meta?.productId && (
          <p className="pv-alert pv-alert--warning" style={{ marginTop: 'var(--space-4)', fontSize: 'var(--fs-xs)' }}>
            No product was selected. The design will be saved as a draft and cannot be added to the cart until you link it to a product.
          </p>
        )}
        {!meta?.variantId && meta?.productId && (
          <p className="pv-alert pv-alert--info" style={{ marginTop: 'var(--space-4)', fontSize: 'var(--fs-xs)' }}>
            No variant selected. Please go back and pick a size / fit before adding to cart.
          </p>
        )}
      </div>
    </Dialog>
  )
}
