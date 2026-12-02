import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SessionLoading from './SessionLoading';

/**
 * Route guard for the brand seller dashboard.
 *
 * - Unauthenticated users go to /brand/login with their destination preserved.
 * - Admins are sent straight to /admin, where they manage brands.
 * - Customers see an access-denied state.
 * - The backend still enforces hasRole('BRAND') on every /brand endpoint.
 */
function BrandRoute({ children }) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <SessionLoading />;
  }

  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/brand/login" replace state={{ from }} />;
  }

  if (user?.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  if (user?.role !== 'BRAND') {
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
            The brand dashboard is only available to brand accounts.
            <Link to="/brand/register"> Apply as a brand</Link> if you want to sell your own products.
          </p>
        </div>
      </section>
    );
  }

  return children;
}

export default BrandRoute;
