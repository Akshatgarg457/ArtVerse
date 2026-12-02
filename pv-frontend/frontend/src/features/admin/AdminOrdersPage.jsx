import { useCallback, useState } from 'react'
import { adminService }  from '../../services/adminService.js'
import { useApi }        from '../../hooks/useApi.js'
import { useToast }      from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import PageHeader        from '../../components/ui/PageHeader.jsx'
import DataState         from '../../components/feedback/DataState.jsx'
import { OrderStatusBadge } from '../orders/orderUi.jsx'
import { formatMoney, formatDate } from '../../utils/format.js'

const STATUS_OPTIONS = ['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','REFUNDED']

export default function AdminOrdersPage() {
  useDocumentTitle('Admin — Orders')
  const toast = useToast()
  const [page, setPage] = useState(0)
  const [updating, setUpdating] = useState(null)

  const fetch = useCallback(() => adminService.getOrders({ page }), [page])
  const { data, loading, error, reload } = useApi(fetch, [page])
  const orders     = data?.items      ?? []
  const totalPages = Math.ceil((data?.totalElements ?? 0) / 20)

  async function updateStatus(orderId, status) {
    setUpdating(orderId)
    try {
      await adminService.updateOrderStatus(orderId, status)
      toast.success('Order status updated.')
      reload()
    } catch (e) {
      toast.error(e.userMessage ?? 'Could not update status.')
    } finally { setUpdating(null) }
  }

  return (
    <div>
      <PageHeader title="Orders" description="Manage all customer orders" />
      <DataState loading={loading} error={error} onRetry={reload} isEmpty={orders.length === 0}
        empty={{ title: 'No orders found' }}>
        <div className="pv-table-wrap">
          <table className="pv-table">
            <thead>
              <tr><th>#</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Update</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 700 }}>{o.orderNumber}</td>
                  <td className="pv-muted">{o.customerName ?? o.customerId ?? '—'}</td>
                  <td>{o.itemCount ?? (o.items?.length ?? '—')}</td>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatMoney(o.total ?? o.totalAmount, o.currency) ?? '—'}</td>
                  <td><OrderStatusBadge status={o.status} /></td>
                  <td className="pv-muted">{formatDate(o.createdAt)}</td>
                  <td>
                    <select className="pv-select" style={{ width: 'auto', fontSize: 'var(--fs-xs)', padding: '3px 28px 3px 8px' }}
                      value={o.status} disabled={updating === o.id}
                      onChange={(e) => updateStatus(o.id, e.target.value)}>
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="pv-pagination">
            <button className="pv-page-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>‹</button>
            {Array.from({ length: Math.min(totalPages, 10) }).map((_, i) => (
              <button key={i} className={`pv-page-btn${i === page ? ' active' : ''}`} onClick={() => setPage(i)}>{i + 1}</button>
            ))}
            <button className="pv-page-btn" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>›</button>
          </div>
        )}
      </DataState>
    </div>
  )
}
