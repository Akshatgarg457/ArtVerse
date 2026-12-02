/**
 * DataState — wraps async content with loading / error / empty states.
 *
 * Props:
 *   loading   — show skeleton or spinner
 *   error     — show error message with retry button
 *   onRetry   — callback for retry button
 *   skeleton  — custom skeleton element (replaces spinner when loading)
 *   isEmpty   — when true, show the `empty` state instead of children
 *   empty     — { icon?, title, description?, action? }
 *   children  — the happy-path content
 */
import { Button, Spinner } from '../ui/index.js'

export default function DataState({ loading, error, onRetry, skeleton, isEmpty, empty, children }) {
  if (loading) {
    return skeleton ?? (
      <div className="pv-state" role="status" aria-label="Loading">
        <Spinner size={32} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="pv-state pv-state--error" role="alert">
        <p className="pv-state__title">Something went wrong</p>
        <p className="pv-state__desc pv-muted">{error}</p>
        {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
      </div>
    )
  }

  if (isEmpty && empty) {
    const Icon = empty.icon
    return (
      <div className="pv-state">
        {Icon && <span className="pv-state__icon"><Icon size={40} aria-hidden="true" /></span>}
        <p className="pv-state__title">{empty.title}</p>
        {empty.description && <p className="pv-state__desc pv-muted">{empty.description}</p>}
        {empty.action && <div style={{ marginTop: 'var(--space-4)' }}>{empty.action}</div>}
      </div>
    )
  }

  return children ?? null
}
