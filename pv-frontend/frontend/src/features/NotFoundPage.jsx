import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="pv-state" style={{ minHeight: '100dvh' }}>
      <span style={{ fontSize: '5rem', lineHeight: 1 }}>404</span>
      <p className="pv-state__title">Page not found</p>
      <p className="pv-state__desc">The page you were looking for doesn't exist.</p>
      <Link to="/" className="pv-btn pv-btn--primary" style={{ marginTop: 'var(--space-3)' }}>Go home</Link>
    </div>
  )
}
