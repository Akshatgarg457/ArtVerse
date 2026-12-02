import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/orders/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { fetchOrders } from '../../services/orders';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCount, formatDateTime, formatPrice } from '../../utils/format';
import './OrdersPage.css';

const SKELETON_ROWS = [0, 1, 2];

function totalQuantityOf(order) {
  if (!Array.isArray(order?.items)) return 0;
  return order.items.reduce((sum, item) => {
    const quantity = Number(item?.quantity);
    return sum + (Number.isInteger(quantity) && quantity > 0 ? quantity : 0);
  }, 0);
}

function OrdersSkeleton() {
  return (
    <ul className="cm-orders__list" role="status" aria-live="polite" aria-label="Loading orders">
      <span className="cm-sr-only">Loading your orders…</span>
      {SKELETON_ROWS.map((row) => (
        <li key={row} className="cm-orders__row" aria-hidden="true">
          <div className="cm-orders__row-head">
            <span className="cm-skeleton cm-orders__skeleton-id" />
            <span className="cm-skeleton cm-orders__skeleton-date" />
          </div>
          <div className="cm-orders__row-meta">
            <span className="cm-skeleton cm-orders__skeleton-badges" />
            <span className="cm-skeleton cm-orders__skeleton-total" />
          </div>
        </li>
      ))}
    </ul>
  );
}

function OrdersState({ tone = 'default', title, message, children }) {
  const isError = tone === 'error';

  return (
    <div className="cm-orders__state" role={isError ? 'alert' : undefined}>
      <span
        className={`cm-orders__state-icon ${isError ? 'is-error' : ''}`.trim()}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
          {isError ? (
            <>
              <path d="M12 4 2.8 20h18.4L12 4Z" strokeLinejoin="round" />
              <path d="M12 9.5v4.5" strokeLinecap="round" />
              <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
            </>
          ) : (
            <>
              <path d="M6 3.5h9.5L19 7v13.5H6V3.5Z" strokeLinejoin="round" />
              <path d="M9 9.5h7M9 13h7M9 16.5h4" strokeLinecap="round" />
            </>
          )}
        </svg>
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {children}
    </div>
  );
}

function OrderRow({ order }) {
  const quantity = totalQuantityOf(order);

  return (
    <li className="cm-orders__row">
      <Link className="cm-orders__row-link" to={`/orders/${order.id}`}>
        <div className="cm-orders__row-head">
          <span className="cm-orders__row-id">Order #{order.id}</span>
          <span className="cm-orders__row-date">{formatDateTime(order.createdAt)}</span>
        </div>
        <div className="cm-orders__row-meta">
          <div className="cm-orders__row-badges">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
          <div className="cm-orders__row-figures">
            <span>
              {formatCount(quantity)} {quantity === 1 ? 'item' : 'items'}
            </span>
            <strong>{formatPrice(order.totalAmount)}</strong>
          </div>
        </div>
      </Link>
    </li>
  );
}

function OrdersPage() {
  const { logout } = useAuth();

  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, orders: null, error: '' });

  const requestKey = reloadKey;
  const isLoading = state.key !== requestKey;

  useEffect(() => {
    const controller = new AbortController();

    fetchOrders({ signal: controller.signal })
      .then((orders) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, orders, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          logout();
          return;
        }
        setState({ key: requestKey, orders: null, error: getApiErrorMessage(error) });
      });

    return () => controller.abort();
  }, [requestKey, logout]);

  return (
    <section className="cm-orders">
      <div className="cm-container">
        <header className="cm-orders__header">
          <span className="cm-eyebrow">Order history</span>
          <h1>Your Orders</h1>
          <p className="cm-orders__subtitle">
            Every order you have placed, with its current fulfilment and payment state.
          </p>
        </header>

        {isLoading ? (
          <OrdersSkeleton />
        ) : state.error ? (
          <OrdersState tone="error" title="We couldn't load your orders" message={state.error}>
            <div className="cm-orders__state-actions">
              <Button onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>
            </div>
          </OrdersState>
        ) : !Array.isArray(state.orders) || state.orders.length === 0 ? (
          <OrdersState
            title="No orders yet"
            message="When you place an order it will appear here with its payment and delivery status."
          >
            <div className="cm-orders__state-actions">
              <Button to="/marketplace">Browse products</Button>
            </div>
          </OrdersState>
        ) : (
          <ul className="cm-orders__list" aria-label="Your orders">
            {state.orders.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default OrdersPage;
