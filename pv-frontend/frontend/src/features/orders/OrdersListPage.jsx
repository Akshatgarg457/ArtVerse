import { useCallback, useState } from 'react'
import { Link }          from 'react-router-dom'
import { ShoppingBag }   from 'lucide-react'
import { orderService }  from '../../services/orderService.js'
import { useApi }        from '../../hooks/useApi.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import DataState         from '../../components/feedback/DataState.jsx'
import PageHeader        from '../../components/ui/PageHeader.jsx'
import { LinkButton }    from '../../components/ui/Button.jsx'
import { OrderStatusBadge } from './orderUi.jsx'
import { formatMoney, formatDate } from '../../utils/format.js'

export default function OrdersListPage() {
  useDocumentTitle('My Orders')

  const [page, setPage] = useState(0)
  const fetch = useCallback(() => orderService.list({ page }), [page])
  const { data, loading, error, reload } = useApi(fetch, [page])

  const items      = data?.items      ?? []
  const totalPages = data?.totalPages ?? 1

  return (
    <div>
      <PageHeader title="My Orders" description="Track all your purchases" />

      <DataState
        loading={loading} error={error} onRetry={reload}
        isEmpty={items.length === 0}
        empty={{
          icon: ShoppingBag,
          title: 'No orders yet',
          description: 'Head to the marketplace to find something you love.',
          action: <LinkButton to="/marketplace">Browse marketplace</LinkButton>,
        }}
      >
        <div className="pv-card" style={{ padding: 0 }}>
          {items.map((order) => (
            <Link key={order.id} to={`/orders/${order.id}`} className="pv-order-row" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div style={{ flex: 1 }}>
                <div className="pv-row" style={{ gap: 'var(--space-2)' }}>
                  <span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>#{order.orderNumber}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="pv-muted" style={{ marginTop: 2 }}>
                  {order.items.length} item{order.items.length !== 1 ? 's' : ''} · {formatDate(order.createdAt)}
                </p>
              </div>
              <span style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 'var(--fs-md)' }}>
                {formatMoney(order.total, order.currency) ?? '—'}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-lg)' }}>›</span>
            </Link>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="pv-pagination">
            <button className="pv-page-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>‹</button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button key={i} className={`pv-page-btn${i === page ? ' active' : ''}`} onClick={() => setPage(i)}>{i + 1}</button>
            ))}
            <button className="pv-page-btn" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>›</button>
          </div>
        )}
      </DataState>
    </div>
  )
}
