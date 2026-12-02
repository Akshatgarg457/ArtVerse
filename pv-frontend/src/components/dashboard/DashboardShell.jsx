import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import './DashboardShell.css';

const ICONS = {
  grid: (
    <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />
  ),
  store: (
    <>
      <path d="M3 9 4.5 4h15L21 9" />
      <path d="M4 9v11h16V9" />
      <path d="M9 20v-6h6v6" />
    </>
  ),
  package: (
    <>
      <path d="M12.9 1.5 21 6v12l-9 5-9-5V6l8.1-4.5a2 2 0 0 1 1.8 0Z" />
      <path d="M12 22V11" />
      <path d="m3.3 7 8.7 4 8.7-4" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </>
  ),
  tag: (
    <>
      <path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z" />
      <circle cx="7.5" cy="7.5" r=".6" />
    </>
  ),
  truck: (
    <>
      <path d="M10 17h4V5H2v12h3" />
      <circle cx="7.5" cy="17.5" r="2.5" />
      <path d="M14 17h1" />
      <circle cx="17.5" cy="17.5" r="2.5" />
      <path d="M14 5h4l3 4v8h-3" />
    </>
  ),
  card: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.9" />
      <path d="M16 3.1a4 4 0 0 1 0 7.8" />
    </>
  ),
  comment: (
    <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.6-.8L3 21l1.9-5.9a8.4 8.4 0 1 1 16.1-3.6Z" />
  ),
  star: (
    <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1Z" />
  ),
  flag: (
    <>
      <path d="M4 21V4" />
      <path d="M4 4h13l-2 4 2 4H4" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <path d="m7 11 4-4 4 4 5-5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  box: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18" />
      <path d="M9 15h6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
    </>
  ),
};

function TabIcon({ name }) {
  const shape = ICONS[name] || ICONS.grid;
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shape}
    </svg>
  );
}

function initialsOf(user) {
  const source = user?.name || user?.displayName || user?.email || 'PV';
  return source
    .replace(/@.*$/, '')
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'PV';
}

export default function DashboardShell({
  variant = 'admin',
  eyebrow,
  title,
  subtitle,
  tabs,
  activeTab,
  onSelectTab,
  statusBadge = null,
  children,
}) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname, activeTab]);

  let lastGroup = null;

  return (
    <div className={`cm-dash cm-dash--${variant}`}>
      {navOpen && (
        <button
          type="button"
          className="cm-dash__scrim"
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
        />
      )}

      <aside className={`cm-dash__sidebar ${navOpen ? 'is-open' : ''}`}>
        <Link to={variant === 'admin' ? '/admin' : '/brand'} className="cm-dash__logo">
          <span className="cm-dash__logo-mark" aria-hidden="true">PV</span>
          <span className="cm-dash__logo-text">
            Product<span>Verse</span>
          </span>
        </Link>

        <nav className="cm-dash__nav" aria-label={variant === 'admin' ? 'Admin sections' : 'Brand sections'}>
          {tabs.map((tab) => {
            const showGroup = tab.group && tab.group !== lastGroup;
            lastGroup = tab.group || lastGroup;
            return (
              <div key={tab.id} className="cm-dash__nav-block">
                {showGroup && <span className="cm-dash__nav-group">{tab.group}</span>}
                <button
                  type="button"
                  className={`cm-dash__nav-item${activeTab === tab.id ? ' is-active' : ''}`}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  onClick={() => {
                    onSelectTab(tab.id);
                    setNavOpen(false);
                  }}
                >
                  <TabIcon name={tab.icon} />
                  <span>{tab.label}</span>
                </button>
              </div>
            );
          })}
        </nav>

        <div className="cm-dash__foot">
          <div className="cm-dash__user">
            <span className="cm-dash__avatar" aria-hidden="true">{initialsOf(user)}</span>
            <span className="cm-dash__user-text">
              <strong>{user?.name || user?.displayName || 'Account'}</strong>
              <span>{user?.email || ''}</span>
            </span>
          </div>
          <div className="cm-dash__foot-actions">
            <button type="button" className="cm-dash__foot-link" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="cm-dash__main">
        <header className="cm-dash__topbar">
          <button
            type="button"
            className="cm-dash__menu"
            aria-label="Open navigation"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(true)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="cm-dash__title">
            {eyebrow && <span className="cm-dash__eyebrow">{eyebrow}</span>}
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>

          <div className="cm-dash__topbar-actions">
            {statusBadge}
            <div className="cm-dash__theme" role="group" aria-label="Theme selection">
              <button
                type="button"
                className={`cm-dash__theme-btn${theme === 'light' ? ' is-active' : ''}`}
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
              >
                Light
              </button>
              <button
                type="button"
                className={`cm-dash__theme-btn${theme === 'dark' ? ' is-active' : ''}`}
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
              >
                Dark
              </button>
            </div>
          </div>
        </header>

        <div className="cm-dash__content">{children}</div>
      </div>
    </div>
  );
}
