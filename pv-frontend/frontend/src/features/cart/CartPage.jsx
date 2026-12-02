import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { Card, LinkButton, PageHeader } from '../../components/ui/index.js'
import DataState from '../../components/feedback/DataState.jsx'
import { useCart } from '../../hooks/useCart.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { formatMoney } from '../../utils/format.js'

export function OrderSummary({ totals, children }) {
  const row = (label, value) => (value == null ? null : <div><dt>{label}</dt><motion.dd key={value} initial={{ opacity: 0.3, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>{formatMoney(value, totals.currency)}</motion.dd></div>)
  return (
    <Card className="pv-summary"><div className="pv-card__body pv-stack">
      <h2 style={{ fontSize: 'var(--fs-lg)', margin: 0 }}>Order summary</h2>
      <dl>
        {row('Subtotal', totals.subtotal)}
        {row('Shipping', totals.shipping)}
        {row('Tax', totals.tax)}
        <div className="pv-total"><dt>Total</dt><motion.dd key={totals.total} initial={{ opacity: 0.3, scale: 1.15 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}>{totals.total == null ? 'Calculated by the server' : formatMoney(totals.total, totals.currency)}</motion.dd></div>
      </dl>
      {children}
    </div></Card>
  )
}

export default function CartPage() {
  useDocumentTitle('Cart')
  const { cart, status, error, refresh, updateQuantity, removeItem } = useCart()
  const [busyId, setBusyId] = useState(null)

  const run = async (id, fn) => { setBusyId(id); await fn(); setBusyId(null) }

  return (
    <div>
      <PageHeader title="Shopping cart" />
      <DataState loading={status === 'loading' || status === 'idle'} error={status === 'error' ? error : null} onRetry={refresh} isEmpty={cart.items.length === 0}
        empty={{ icon: ShoppingCart, title: 'Your cart is empty', description: 'Add a product from the marketplace or design your own.', action: <LinkButton to="/marketplace">Browse marketplace</LinkButton> }}>
        <div className="pv-cart-layout">
          <Card>
            <AnimatePresence initial={false} mode="popLayout">
            {cart.items.map((item) => (
              <motion.div
                key={item.id}
                layout
                className="pv-line pv-motion"
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 80, transition: { duration: 0.25 } }}
                transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              >
                <div className="pv-line__img">{item.imageUrl ? <img src={item.imageUrl} alt="" /> : <ShoppingCart size={24} aria-hidden="true" className="pv-muted" />}</div>
                <div style={{ minWidth: 0 }}>
                  <strong>{item.productName}</strong>
                  <div className="pv-hint">{[item.variantLabel, item.designName && `Design: ${item.designName}`].filter(Boolean).join(' · ')}</div>
                  <div>{formatMoney(item.unitPrice, cart.currency) ?? <span className="pv-muted">Price unavailable</span>}</div>
                  {item.available === false && <span className="pv-error-text">No longer available. Remove it to continue.</span>}
                </div>
                <div className="pv-line__actions pv-row" style={{ justifyContent: 'flex-end' }}>
                  <div className="pv-qty" role="group" aria-label={`Quantity for ${item.productName}`}>
                    <button type="button" className="pv-icon-btn" aria-label="Decrease quantity" disabled={busyId === item.id || item.quantity <= 1} onClick={() => run(item.id, () => updateQuantity(item.id, item.quantity - 1))}><Minus size={14} aria-hidden="true" /></button>
                    <span aria-live="polite"><AnimatePresence mode="wait" initial={false}><motion.span key={item.quantity} style={{ display: 'inline-block' }} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} transition={{ duration: 0.15 }}>{item.quantity}</motion.span></AnimatePresence></span>
                    <button type="button" className="pv-icon-btn" aria-label="Increase quantity" disabled={busyId === item.id} onClick={() => run(item.id, () => updateQuantity(item.id, item.quantity + 1))}><Plus size={14} aria-hidden="true" /></button>
                  </div>
                  <button type="button" className="pv-icon-btn" aria-label={`Remove ${item.productName}`} disabled={busyId === item.id} onClick={() => run(item.id, () => removeItem(item.id))}><Trash2 size={16} aria-hidden="true" /></button>
                </div>
              </motion.div>
            ))}
            </AnimatePresence>
          </Card>
          <OrderSummary totals={cart}>
            <LinkButton to="/checkout" size="lg" aria-disabled={cart.items.some((i) => i.available === false)}>Continue to checkout</LinkButton>
            <Link to="/marketplace" style={{ fontSize: 'var(--fs-sm)', textAlign: 'center' }}>Keep shopping</Link>
          </OrderSummary>
        </div>
      </DataState>
    </div>
  )
}
