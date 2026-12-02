import { useCallback, useState } from 'react'
import { adminService }  from '../../services/adminService.js'
import { useApi }        from '../../hooks/useApi.js'
import { useToast }      from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import PageHeader        from '../../components/ui/PageHeader.jsx'
import DataState         from '../../components/feedback/DataState.jsx'
import Badge             from '../../components/ui/Badge.jsx'
import { formatDate }    from '../../utils/format.js'

const STATUS_OPTIONS = ['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']

export default function AdminUsersPage() {
  useDocumentTitle('Admin — Users')
  const toast    = useToast()
  const [page, setPage] = useState(0)
  const [updating, setUpdating] = useState(null)

  const fetch = useCallback(() => adminService.getUsers({ page }), [page])
  const { data, loading, error, reload } = useApi(fetch, [page])
  const users      = data?.items      ?? []
  const totalPages = Math.ceil((data?.totalElements ?? 0) / 20)

  async function updateStatus(userId, status) {
    setUpdating(userId)
    try {
      await adminService.updateUserStatus(userId, status)
      toast.success('User status updated.')
      reload()
    } catch (e) {
      toast.error(e.userMessage ?? 'Could not update status.')
    } finally { setUpdating(null) }
  }

  return (
    <div>
      <PageHeader title="Users" description="Manage all registered users" />
      <DataState loading={loading} error={error} onRetry={reload} isEmpty={users.length === 0}
        empty={{ title: 'No users found' }}>
        <div className="pv-table-wrap">
          <table className="pv-table">
            <thead>
              <tr>
                <th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.displayName ?? u.name}</td>
                  <td className="pv-muted">{u.email}</td>
                  <td><Badge tone={u.role === 'ADMIN' ? 'red' : u.role === 'BRAND' ? 'gold' : 'default'}>{u.role}</Badge></td>
                  <td><Badge tone={u.status === 'ACTIVE' ? 'green' : u.status === 'SUSPENDED' ? 'red' : 'default'}>{u.status}</Badge></td>
                  <td className="pv-muted">{formatDate(u.createdAt)}</td>
                  <td>
                    <select className="pv-select" style={{ width: 'auto', fontSize: 'var(--fs-xs)', padding: '3px 28px 3px 8px' }}
                      value={u.status} disabled={updating === u.id || u.role === 'ADMIN'}
                      onChange={(e) => updateStatus(u.id, e.target.value)}>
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
