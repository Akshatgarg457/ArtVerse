import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { Card, LinkButton, PageHeader } from '../../components/ui/index.js'
import DataState from '../../components/feedback/DataState.jsx'
import { StatusBadge } from './orderUi.jsx'
import { OrderSummary } from '../cart/CartPage.jsx'
import { orderService } from '../../services/orderService.js'
import { useApi } from '../../hooks/useApi.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { formatDate, formatMoney } from '../../utils/format.js'

function SuccessMark() {
  return (
    <span className="pv-success">
      <motion.span style={{ display: 'grid' }} initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
        <CheckCircle2 size={22} aria-hidden="true" />
      </motion.span>
      <span className="pv-burst" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => {
          const angle = (i / 14) * Math.PI * 2
          return (
            <motion.i
              key={i}
              style={{ background: i % 2 ? 'var(--accent)' : 'var(--primary)' }}
              initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              animate={{ x: Math.cos(angle) * 56, y: Math.sin(angle) * 56, scale: 0, opacity: 0 }}
              transition={{ duration: 0.95, ease: 'easeOut', delay: 0.2 }}
            />
          )
        })}
      </span>
    </span>
  )
}

// Used for both order details and the post-checkout confirmation (confirmation=true).
export default function OrderDetailPage({ confirmation = false }) {
  const { orderId } = useParams()
  const { data: order, error, loading, reload } = useApi(() => orderService.get(orderId), [orderId])
  useDocumentTitle(confirmation ? 'Order confirmation' : 'Order details')
  const a = order?.shippingAddress

  return (
    <div>
      <DataState loading={loading} error={error} onRetry={reload}>
        {order && (
          <>
            {confirmation && (
              <div className="pv-alert pv-alert--info" role="status" style={{ marginBottom: 'var(--space-5)', display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
                <SuccessMark />
                <span>The server recorded your order as <strong>#{order.orderNumber}</strong> with status <strong>{order.status.toLowerCase()}</strong>.</span>
              </div>
            )}
            <PageHeader title={`Order #${order.orderNumber}`} description={`Placed ${formatDate(order.createdAt, true)}`} actions={<StatusBadge status={order.status} />} />
            <div className="pv-cart-layout">
              <Card>
                {order.items.map((i) => (
                  <div key={i.id ?? `${i.productId}-${i.variantId}`} className="pv-line" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                    <div><strong>{i.productName}</strong><div className="pv-hint">{[i.variantLabel, i.designName && `Design: ${i.designName}`].filter(Boolean).join(' · ')}</div><div className="pv-hint">Quantity: {i.quantity}</div></div>
                    <div>{formatMoney(i.lineTotal ?? (i.unitPrice != null ? i.unitPrice * i.quantity : null), order.currency) ?? '—'}</div>
                  </div>
                ))}
                {order.items.length === 0 && <p className="pv-muted pv-card__body" style={{ margin: 0 }}>The server returned no line items for this order.</p>}
              </Card>
              <div className="pv-stack">
                <OrderSummary totals={order} />
                {a && (
                  <Card><div className="pv-card__body"><h2 style={{ fontSize: 'var(--fs-md)' }}>Shipping to</h2>
                    <address style={{ fontStyle: 'normal', color: 'var(--text-muted)' }}>{[a.fullName, a.line1, a.line2, [a.city, a.state, a.postalCode].filter(Boolean).join(', '), a.country].filter(Boolean).map((l, idx) => <div key={idx}>{l}</div>)}</address>
                  </div></Card>
                )}
              </div>
            </div>
            <p style={{ marginTop: 'var(--space-5)' }}>{confirmation ? <LinkButton to="/orders" variant="secondary">View all orders</LinkButton> : <Link to="/orders">← All orders</Link>}</p>
          </>
        )}
      </DataState>
    </div>
  )
}
