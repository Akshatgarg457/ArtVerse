import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SessionLoading from './SessionLoading';

/**
 * Route guard for admin-only pages.
 *
 * - Unauthenticated users are redirected to /login with their destination preserved.
 * - Authenticated non-admin users see an access-denied state.
 * - The backend remains the authority; this guard only shapes the UI.
 */
function AdminRoute({ children }) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <SessionLoading />;
  }

  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/admin/login" replace state={{ from }} />;
  }

  if (user?.role !== 'ADMIN') {
    return (
      <section className="cm-admin-denied">
        <div className="cm-container cm-admin-denied__inner">
          <div className="cm-admin-denied__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="m4.93 4.93 14.14 14.14" />
            </svg>
          </div>
          <h1 className="cm-admin-denied__title">Access Denied</h1>
          <p className="cm-admin-denied__text">
            You do not have permission to access the admin dashboard.
            This area is restricted to administrators.
          </p>
        </div>
      </section>
    );
  }

  return children;
}

export default AdminRoute;
