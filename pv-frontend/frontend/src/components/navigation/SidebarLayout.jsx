import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Image, ShoppingCart, Package, Users,
  Store, Globe, UserCircle, ClipboardList
} from 'lucide-react'
import { useAuth }  from '../../hooks/useAuth.js'
import { useCart }  from '../../hooks/useCart.js'
import Logo from './Logo.jsx'

const CUSTOMER_LINKS = [
  { to: '/dashboard',  label: 'Dashboard',   icon: LayoutDashboard, end: true },
  { to: '/my-designs', label: 'My Designs',   icon: Image },
  { to: '/studio',     label: 'Studio',       icon: Globe },
  { to: '/cart',       label: 'Cart',         icon: ShoppingCart },
  { to: '/orders',     label: 'Orders',       icon: Package },
  { to: '/marketplace',label: 'Marketplace',  icon: Store },
  { to: '/community',  label: 'Community',    icon: Users },
  { to: '/profile',    label: 'Profile',      icon: UserCircle },
]

const ADMIN_LINKS = [
  { to: '/admin',        label: 'Overview',  icon: LayoutDashboard, end: true },
  { to: '/admin/users',  label: 'Users',     icon: Users },
  { to: '/admin/orders', label: 'Orders',    icon: ClipboardList },
]

export default function SidebarLayout() {
  const { user, isAdmin, logout } = useAuth()
  const { count }                 = useCart()
  const links = isAdmin ? ADMIN_LINKS : CUSTOMER_LINKS

  return (
    <aside className="pv-sidebar" aria-label="Main navigation">
      <div style={{ padding: 'var(--space-3) var(--space-4) var(--space-4)' }}>
        <Logo />
      </div>

      <nav>
        {isAdmin && (
          <div className="pv-sidebar__section-label">Admin</div>
        )}
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => `pv-sidebar__item${isActive ? ' active' : ''}`}
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="pv-sidebar-pill"
                    className="pv-sidebar__item-bg"
                    style={{ position: 'absolute', inset: 0, borderRadius: 'var(--radius-md)', background: 'var(--primary-soft)', zIndex: -1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon size={18} aria-hidden="true" />
                <span style={{ flex: 1 }}>{label}</span>
                {label === 'Cart' && count > 0 && (
                  <span className="pv-badge pv-badge--teal" style={{ fontSize: '0.65rem', padding: '1px 6px' }}>{count}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="pv-sidebar__footer">
        <div style={{ marginBottom: 'var(--space-2)', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600, truncate: true }}>
          {user?.name ?? user?.email}
        </div>
        <button className="pv-btn pv-btn--ghost pv-stretch" style={{ justifyContent: 'flex-start', fontSize: 'var(--fs-xs)' }} onClick={logout}>
          Sign out
        </button>
      </div>
    </aside>
  )
}
