import { useLayoutEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import { useAuth } from '../../context/AuthContext';
import './MainLayout.css';

const DASHBOARD_PREFIXES = ['/admin', '/brand'];
const PUBLIC_BRAND_PATHS = ['/admin/login', '/brand/login', '/brand/register'];
const PUBLIC_AUTH_PATHS = ['/admin/login', '/brand/login', '/brand/register', '/login', '/register', '/forgot-password'];
const ROLE_HOME = { ADMIN: '/admin', BRAND: '/brand' };

function isStandaloneDashboard(pathname) {
  if (PUBLIC_BRAND_PATHS.includes(pathname)) return false;
  return DASHBOARD_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function MainLayout({ children }) {
  const { pathname, hash } = useLocation();
  const { role } = useAuth();

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  // Keep in-page filters and anchors independent of page navigation.
  useLayoutEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);

  const roleHome = ROLE_HOME[role];
  const inOwnArea = Boolean(roleHome) && (pathname === roleHome || pathname.startsWith(`${roleHome}/`));

  // Admins live in the console and brands in the studio; the storefront is a customer surface.
  if (roleHome && !inOwnArea && !PUBLIC_AUTH_PATHS.includes(pathname)) {
    return <Navigate to={roleHome} replace />;
  }

  if (isStandaloneDashboard(pathname)) {
    return (
      <div className="cm-layout cm-layout--dashboard">
        <main className="cm-layout__main">{children}</main>
      </div>
    );
  }

  return (
    <div className="cm-layout">
      <Navbar />
      <main className="cm-layout__main">{children}</main>
      <Footer />
    </div>
  );
}

export default MainLayout;
