import { Card, PageHeader } from '../../components/ui/index.js'
import DataState from '../../components/feedback/DataState.jsx'
import { adminService } from '../../services/adminService.js'
import { useApi } from '../../hooks/useApi.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import CountUp from '../../motion/CountUp.jsx'

const LABELS = { totalUsers: 'Users', totalProducts: 'Products', totalOrders: 'Orders', totalDesigns: 'Designs', pendingOrders: 'Pending orders', revenue: 'Revenue' }

export default function AdminDashboardPage() {
  useDocumentTitle('Admin')
  const { data, error, loading, reload } = useApi(() => adminService.stats(), [])
  const entries = Object.entries(data ?? {}).filter(([k, v]) => LABELS[k] && (typeof v === 'number' || typeof v === 'string'))
  return (
    <div>
      <PageHeader title="Admin overview" description="Figures come straight from the admin stats endpoint." />
      <DataState loading={loading} error={error} onRetry={reload} isEmpty={entries.length === 0} empty={{ title: 'No statistics returned', description: 'The server responded without any recognised figures.' }}>
        <div className="pv-grid">{entries.map(([k, v]) => <Card key={k}><div className="pv-stat"><strong><CountUp value={v} /></strong><span>{LABELS[k]}</span></div></Card>)}</div>
      </DataState>
    </div>
  )
}
