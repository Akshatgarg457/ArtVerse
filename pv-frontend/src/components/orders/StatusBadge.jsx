import './StatusBadge.css';

const ORDER_TONES = {
  PENDING: 'neutral',
  CONFIRMED: 'info',
  PROCESSING: 'info',
  SHIPPED: 'info',
  DELIVERED: 'success',
  CANCELLED: 'danger',
};

const PAYMENT_TONES = {
  PENDING: 'neutral',
  PAID: 'success',
  FAILED: 'danger',
  REFUNDED: 'neutral',
};

export function OrderStatusBadge({ status }) {
  const tone = ORDER_TONES[status] || 'neutral';
  return <span className={`cm-badge cm-badge--${tone}`}>{status}</span>;
}

export function PaymentStatusBadge({ status }) {
  if (!status) return null;
  const tone = PAYMENT_TONES[status] || 'neutral';
  return <span className={`cm-badge cm-badge--${tone}`}>{status}</span>;
}
