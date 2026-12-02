/**
 * Route guard components.
 *
 *  <RequireAuth>       — redirect to /login if not authenticated
 *  <RequireAdmin>      — redirect to / if not ADMIN
 *  <RequireGuest>      — redirect to /dashboard if already authenticated
 *  <RequireNotBanned>  — show suspended notice if user.status === 'SUSPENDED'
 */
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import Spinner from '../components/ui/Spinner.jsx'

export function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="pv-state"><Spinner size={32} /></div>
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}

export function RequireAdmin({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="pv-state"><Spinner size={32} /></div>
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />
  if (!isAdmin) return <Navigate to="/" replace />
  return children
}

export function RequireGuest({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <div className="pv-state"><Spinner size={32} /></div>
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return children
}

export function RequireNotBanned({ children }) {
  const { user } = useAuth()
  if (user?.status === 'SUSPENDED') {
    return (
      <div className="pv-state">
        <p className="pv-state__title" style={{ color: 'var(--danger)' }}>Account suspended</p>
        <p className="pv-state__desc">Your account has been suspended. Please contact support.</p>
      </div>
    )
  }
  return children
}
