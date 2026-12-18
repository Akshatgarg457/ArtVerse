import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Button from '../common/Button';
import NotificationBell from './NotificationBell';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { formatCount } from '../../utils/format';
import './Navbar.css';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/community', label: 'Community', hideFor: ['ADMIN', 'BRAND'] },
  { to: '/design-studio', label: 'Design Studio', hideFor: ['ADMIN', 'BRAND'] },
  { to: '/designs', label: 'My Designs', authOnly: true, hideFor: ['ADMIN', 'BRAND'] },
];

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function Navbar() {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const { itemCount } = useCart();
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
  };

  const visibleLinks = NAV_LINKS.filter((link) => {
    if (link.hideFor?.includes(user?.role)) return false;
    if (link.authOnly) return isAuthenticated;
    return true;
  });

  return (
    <header className="cm-navbar">
      <div className="cm-container cm-navbar__inner">
        <Link to="/" className="cm-navbar__brand" onClick={closeMenu} aria-label="ProductVerse Home">
          <span className="cm-navbar__logo" aria-hidden="true">
            PV
          </span>
          <span className="cm-navbar__name">
            Product<span>Verse</span>
          </span>
        </Link>

        <nav className={`cm-navbar__links ${menuOpen ? 'is-open' : ''}`} aria-label="Primary">
          {visibleLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? 'cm-navbar__link is-active' : 'cm-navbar__link')}
              onClick={closeMenu}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className={`cm-navbar__actions ${menuOpen ? 'is-open' : ''}`}>
          {/* Dual Theme Switcher (Separate Light & Dark buttons) */}
          <div className="cm-navbar__theme-group" role="group" aria-label="Theme selection">
            <button
              type="button"
              className={`cm-navbar__theme-btn ${theme === 'light' ? 'is-active' : ''}`}
              onClick={() => setTheme('light')}
              aria-label="Light theme"
              aria-pressed={theme === 'light'}
              title="Light theme"
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <span>Light</span>
            </button>
            <button
              type="button"
              className={`cm-navbar__theme-btn ${theme === 'dark' ? 'is-active' : ''}`}
              onClick={() => setTheme('dark')}
              aria-label="Dark theme"
              aria-pressed={theme === 'dark'}
              title="Dark theme"
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
              <span>Dark</span>
            </button>
          </div>

          {isAuthenticated && !isInitializing && <NotificationBell />}

          <NavLink
            to="/cart"
            className={({ isActive }) => (isActive ? 'cm-navbar__cart is-active' : 'cm-navbar__cart')}
            onClick={closeMenu}
            aria-label={itemCount > 0 ? `Cart, ${formatCount(itemCount)} items` : 'Cart'}
          >
            <span className="cm-navbar__cart-icon">
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <circle cx="9" cy="20" r="1.4" />
                <circle cx="17" cy="20" r="1.4" />
                <path
                  d="M3 4h2.2l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L21 8H6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {itemCount > 0 && (
                <span className="cm-navbar__cart-badge" aria-hidden="true">
                  {formatCount(itemCount)}
                </span>
              )}
            </span>
            <span>Cart</span>
          </NavLink>

          {isInitializing ? (
            <span className="cm-navbar__session" aria-hidden="true" />
          ) : isAuthenticated ? (
            <>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  isActive ? 'cm-navbar__profile is-active' : 'cm-navbar__profile'
                }
                onClick={closeMenu}
              >
                <span className="cm-navbar__avatar" aria-hidden="true">
                  {getInitials(user.name)}
                </span>
                <span>Profile</span>
              </NavLink>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button to="/login" variant="ghost" size="sm" onClick={closeMenu}>
                Login
              </Button>
              <Button to="/register" variant="primary" size="sm" onClick={closeMenu}>
                Register
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className={`cm-navbar__toggle ${menuOpen ? 'is-open' : ''}`}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}

export default Navbar;
