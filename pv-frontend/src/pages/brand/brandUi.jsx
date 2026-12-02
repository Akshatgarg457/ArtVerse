import { useEffect } from 'react';
import Button from '../../components/common/Button';
import Dialog from '../../components/common/Dialog';

export function Toast({ type, message, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div className={`cm-brand-toast cm-brand-toast--${type}`} role="alert">
      <span>{message}</span>
      <button type="button" className="cm-brand-toast__dismiss" onClick={onDismiss}>Dismiss</button>
    </div>
  );
}

export function ErrorBlock({ message, onRetry }) {
  return (
    <div className="cm-brand-error">
      <p className="cm-brand-error__message">{message}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Try Again</Button>}
    </div>
  );
}

export function PanelSkeleton({ rows = 3 }) {
  return (
    <div className="cm-brand-skeleton" role="status" aria-live="polite">
      <span className="cm-sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="cm-brand-skeleton__row cm-skeleton">&nbsp;</div>
      ))}
    </div>
  );
}

export function MetricSkeleton({ count = 4 }) {
  return (
    <div className="cm-brand-metrics">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="cm-brand-metric">
          <span className="cm-brand-metric__label cm-skeleton" style={{ width: 90 }}>&nbsp;</span>
          <span className="cm-brand-metric__value cm-skeleton" style={{ width: 60 }}>&nbsp;</span>
        </div>
      ))}
    </div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`cm-brand-badge cm-brand-badge--${status}`}>{status}</span>;
}

export function MetricCard({ label, value, sub }) {
  return (
    <div className="cm-brand-metric">
      <span className="cm-brand-metric__label">{label}</span>
      <span className="cm-brand-metric__value">{value}</span>
      {sub && <span className="cm-brand-metric__sub">{sub}</span>}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="cm-brand-empty">
      <div className="cm-brand-empty__title">{title}</div>
      {text && <p className="cm-brand-empty__text">{text}</p>}
      {action}
    </div>
  );
}

export function BrandDialog({ title, eyebrow, onClose, children }) {
  return (
    <Dialog title={title} eyebrow={eyebrow} onClose={onClose}>
      {children}
    </Dialog>
  );
}

export function ConfirmBrandDialog({ title, message, confirmLabel = 'Confirm', variant = 'danger', loading = false, onConfirm, onClose }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="cm-brand-confirm__body">{message}</p>
      <div className="cm-brand-confirm__actions">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant={variant} size="sm" onClick={onConfirm} disabled={loading}>
          {loading ? 'Processing…' : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
