import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronDown, LayoutDashboard, LogOut, Menu, ShieldCheck, ShoppingCart, User, X } from 'lucide-react'
import Logo from './Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { Dropdown, LinkButton } from '../ui/index.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { EASE_OUT } from '../../motion/presets.js'

const LINKS = [
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/community', label: 'Community' },
  { to: '/studio', label: 'Design Studio' },
]

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const barRef = useRef(null)

  useEffect(() => { setMenuOpen(false) }, [location.pathname])

  // Scroll progress bar + "scrolled" state, driven by one passive listener.
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`
      setScrolled(window.scrollY > 8)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [location.pathname])

  const items = [
    { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} aria-hidden="true" />, onSelect: () => navigate('/dashboard') },
    { key: 'designs', label: 'My designs', icon: <User size={16} aria-hidden="true" />, onSelect: () => navigate('/my-designs') },
    { key: 'profile', label: 'Profile', icon: <User size={16} aria-hidden="true" />, onSelect: () => navigate('/profile') },
    ...(isAdmin ? [{ key: 'admin', label: 'Admin', icon: <ShieldCheck size={16} aria-hidden="true" />, onSelect: () => navigate('/admin') }] : []),
    { key: 'logout', label: 'Sign out', icon: <LogOut size={16} aria-hidden="true" />, separatorBefore: true, onSelect: () => { logout(); navigate('/') } },
  ]

  return (
    <motion.header
      className={`pv-nav ${scrolled ? 'is-scrolled' : ''}`.trim()}
      initial={{ y: '-100%' }}
      animate={{ y: 0 }}
      transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.05 }}
    >
      <div className="pv-nav__progress" ref={barRef} aria-hidden="true" />
      <div className="pv-container pv-nav__inner">
        <Logo />
        <nav id="primary-nav" aria-label="Primary" className={`pv-nav__links ${menuOpen ? 'is-open' : ''}`}>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className="pv-nav__link">
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="pv-nav-pill" className="pv-nav__pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span>{l.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="pv-nav__actions">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <NavLink to="/cart" className="pv-icon-btn" aria-label={count ? `Shopping cart, ${count} items` : 'Shopping cart'}>
                <ShoppingCart size={18} aria-hidden="true" />
                {count > 0 && (
                  <motion.span
                    key={count}
                    className="pv-cart-count"
                    aria-hidden="true"
                    initial={{ scale: 0.3, rotate: -25 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 14 }}
                  >
                    {count}
                  </motion.span>
                )}
              </NavLink>
              <Dropdown
                label="Account"
                items={items}
                trigger={({ open, triggerProps }) => (
                  <button type="button" className="pv-btn pv-btn--secondary pv-btn--sm" {...triggerProps}>
                    <User size={16} aria-hidden="true" />
                    <span>{user?.name || 'Account'}</span>
                    <ChevronDown size={14} aria-hidden="true" className={`pv-chevron ${open ? 'is-open' : ''}`} />
                  </button>
                )}
              />
            </>
          ) : (
            <>
              <LinkButton to="/login" variant="ghost" size="sm">Sign in</LinkButton>
              <LinkButton to="/register" size="sm">Join</LinkButton>
            </>
          )}
        </div>
        <button type="button" className="pv-icon-btn pv-nav__menu-btn" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="primary-nav" onClick={() => setMenuOpen((o) => !o)}>
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>
    </motion.header>
  )
}
