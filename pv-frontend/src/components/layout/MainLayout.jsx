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
  const { pathname } = useLocation();
  const { role } = useAuth();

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
