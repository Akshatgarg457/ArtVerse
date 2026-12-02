import Badge from '../../components/ui/Badge.jsx'

const STATUS_MAP = {
  PENDING:    { tone: 'default', label: 'Pending' },
  CONFIRMED:  { tone: 'teal',   label: 'Confirmed' },
  PROCESSING: { tone: 'teal',   label: 'Processing' },
  SHIPPED:    { tone: 'gold',   label: 'Shipped' },
  DELIVERED:  { tone: 'green',  label: 'Delivered' },
  CANCELLED:  { tone: 'red',    label: 'Cancelled' },
  REFUNDED:   { tone: 'red',    label: 'Refunded' },
}

export function OrderStatusBadge({ status }) {
  const { tone, label } = STATUS_MAP[status] ?? { tone: 'default', label: status }
  return <Badge tone={tone}>{label}</Badge>
}

// Alias used by OrderDetailPage (imported as StatusBadge)
export const StatusBadge = OrderStatusBadge
