import { Link } from 'react-router-dom'
import { Brush, Package, ShoppingCart } from 'lucide-react'
import { Card, LinkButton, PageHeader } from '../../components/ui/index.js'
import DataState from '../../components/feedback/DataState.jsx'
import DesignCard from '../../components/designs/DesignCard.jsx'
import { designService } from '../../services/designService.js'
import { orderService } from '../../services/orderService.js'
import { useApi } from '../../hooks/useApi.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import CountUp from '../../motion/CountUp.jsx'

function Stat({ icon: Icon, label, value, to, state }) {
  return (
    <Card interactive><Link to={to} className="pv-stat" style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
      <Icon size={20} aria-hidden="true" className="pv-muted" />
      <strong>{state === 'loading' ? '…' : state === 'error' ? '—' : <CountUp value={value} />}</strong>
      <span>{label}{state === 'error' ? ' (unavailable)' : ''}</span>
    </Link></Card>
  )
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard')
  const { user } = useAuth()
  const { count } = useCart()
  const designs = useApi(() => designService.list({ size: 4 }), [])
  const orders = useApi(() => orderService.list({ size: 1 }), [])
  const st = (r) => (r.loading ? 'loading' : r.error ? 'error' : 'ok')

  return (
    <div>
      <PageHeader title={`Hello${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`} description="Pick up where you left off." actions={<LinkButton to="/studio" leftIcon={<Brush size={16} aria-hidden="true" />}>New design</LinkButton>} />
      <div className="pv-grid" style={{ marginBottom: 'var(--space-6)' }}>
        <Stat icon={Brush} label="Saved designs" value={designs.data?.totalElements ?? 0} to="/my-designs" state={st(designs)} />
        <Stat icon={Package} label="Orders" value={orders.data?.totalElements ?? 0} to="/orders" state={st(orders)} />
        <Stat icon={ShoppingCart} label="Items in cart" value={count} to="/cart" state="ok" />
      </div>
      <h2 style={{ fontSize: 'var(--fs-xl)' }}>Recent designs</h2>
      <DataState loading={designs.loading} error={designs.error} onRetry={designs.reload} isEmpty={!designs.data?.items.length} empty={{ icon: Brush, title: 'No designs yet', description: 'Your saved designs show up here.', action: <LinkButton to="/studio">Start designing</LinkButton> }}>
        <div className="pv-grid">{designs.data?.items.map((d) => <DesignCard key={d.id} design={d} to={`/my-designs/${encodeURIComponent(d.id)}`} />)}</div>
      </DataState>
    </div>
  )
}
