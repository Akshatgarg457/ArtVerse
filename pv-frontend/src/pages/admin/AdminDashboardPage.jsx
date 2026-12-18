import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/common/Button';
import Dialog from '../../components/common/Dialog';
import {
  fetchDashboardMetrics,
  fetchPlatformAnalytics,
  fetchAdminUsers,
  fetchAdminOrders,
  updateOrderStatus,
  fetchAllProducts,
  fetchProductVariants,
  createProduct,
  updateProduct,
  deactivateProduct,
  createProductVariant,
  updateProductVariant,
  fetchAllCategories,
  createCategory,
  updateCategory,
  deactivateCategory,
  fetchAdminBrands,
  fetchBrandHistory,
  approveBrand,
  rejectBrand,
  suspendBrand,
  reactivateBrand,
  fetchAdminProducts,
  approveProduct,
  rejectProduct,
  suspendProduct,
  restoreProduct,
  publishProduct,
  fetchAdminPayments,
  fetchAdminReports,
  resolveAdminReport,
  fetchAdminReviews,
  removeAdminReview,
  fetchPlatformSettings,
  updatePlatformSetting,
  fetchAuditLogs,
  fetchAdminCommunityDesign,
  archiveAdminCommunityDesign,
} from '../../services/admin';
import {
  fetchCommunityFeedPage,
  mapFeedItem,
  deleteDesignComment,
} from '../../services/community';
import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../services/notifications';
import { formatPrice, formatCount, formatDateTime } from '../../utils/format';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import AiImagePanel from '../../components/ai/AiImagePanel';
import DashboardShell from '../../components/dashboard/DashboardShell';
import './AdminDashboardPage.css';

// ── Constants ──────────────────────────────────────────────────────

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'grid', group: 'Operations' },
  { id: 'brand-applications', label: 'Brand Applications', icon: 'store', group: 'Catalog' },
  { id: 'brands', label: 'Brands', icon: 'store', group: 'Catalog' },
  { id: 'products', label: 'Products', icon: 'package', group: 'Catalog' },
  { id: 'product-approvals', label: 'Product Approvals', icon: 'check', group: 'Catalog' },
  { id: 'categories', label: 'Categories', icon: 'tag', group: 'Catalog' },
  { id: 'orders', label: 'Orders', icon: 'truck', group: 'Commerce' },
  { id: 'payments', label: 'Payments', icon: 'card', group: 'Commerce' },
  { id: 'users', label: 'Customers', icon: 'users', group: 'People' },
  { id: 'community', label: 'Community', icon: 'comment', group: 'Moderation' },
  { id: 'reviews', label: 'Reviews', icon: 'star', group: 'Moderation' },
  { id: 'reports', label: 'Reports', icon: 'flag', group: 'Moderation' },
  { id: 'analytics', label: 'Analytics', icon: 'chart', group: 'Insights' },
  { id: 'notifications', label: 'Notifications', icon: 'bell', group: 'System' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'System' },
  { id: 'audit-logs', label: 'Audit Logs', icon: 'history', group: 'System' },
];

const BRAND_STATUSES = ['DRAFT', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'];
const PRODUCT_STATUSES = ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PUBLISHED', 'UNPUBLISHED', 'REJECTED', 'SUSPENDED'];
const PAYMENT_STATUSES = ['CREATED', 'PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'];
const REPORT_STATUSES = ['OPEN', 'DISMISSED', 'ACTIONED'];

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

const TAB_ICONS = {
  grid: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  package: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.89 1.45 21 6v12l-9 5-9-5V6l8.11-4.55a2 2 0 0 1 1.78 0Z" /><path d="M12 22V11" /><path d="m3.3 7 8.7 4 8.7-4" />
    </svg>
  ),
  tag: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
      <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
    </svg>
  ),
  truck: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 17h4V5H2v12h3" /><circle cx="7.5" cy="17.5" r="2.5" /><path d="M14 17h1" /><circle cx="17.5" cy="17.5" r="2.5" />
      <path d="M14 5h4l3 4v8h-3" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  chart: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="m7 11 4-4 4 4 5-5" />
    </svg>
  ),
  store: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9 4.5 4h15L21 9" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M5 12v8h14v-8" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m9 11 3 3L22 4" />
    </svg>
  ),
  card: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" />
    </svg>
  ),
  flag: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><path d="M4 22v-7" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 3" />
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
    </svg>
  ),
  comment: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  bell: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  ),
};

// ── Toast Component ────────────────────────────────────────────────

function Toast({ type, message, onDismiss }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div className={`cm-admin-toast cm-admin-toast--${type}`} role="alert">
      <span>{message}</span>
      <button type="button" className="cm-admin-toast__dismiss" onClick={onDismiss}>Dismiss</button>
    </div>
  );
}

// ── Error Block ────────────────────────────────────────────────────

function ErrorBlock({ message, onRetry }) {
  return (
    <div className="cm-admin-error">
      <div className="cm-admin-error__icon">
        <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" />
        </svg>
      </div>
      <p className="cm-admin-error__message">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>Try Again</Button>
      )}
    </div>
  );
}

// ── Skeleton Metrics ───────────────────────────────────────────────

function MetricSkeleton({ count = 4 }) {
  return (
    <div className="cm-metrics">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="cm-metric cm-metric--skeleton">
          <div className="cm-metric__label"><span className="cm-skeleton" style={{ width: 80, height: 12 }}>&nbsp;</span></div>
          <div className="cm-metric__value cm-skeleton">&nbsp;</div>
        </div>
      ))}
    </div>
  );
}

// ── Confirm Dialog ─────────────────────────────────────────────────

function ConfirmDialog({ title, message, confirmLabel = 'Confirm', variant = 'danger', onConfirm, onClose, loading = false }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="cm-confirm-body">{message}</p>
      <div className="cm-confirm-actions">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant={variant} size="sm" onClick={onConfirm} disabled={loading}>
          {loading ? 'Processing…' : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}

// ── Metric Card ────────────────────────────────────────────────────

function MetricCard({ label, value, sub, iconVariant = 'primary', children }) {
  return (
    <div className="cm-metric">
      <div className="cm-metric__label">
        {children && <span className={`cm-metric__icon cm-metric__icon--${iconVariant}`}>{children}</span>}
        <span>{label}</span>
      </div>
      <div className="cm-metric__value">{value}</div>
      {sub && <div className="cm-metric__sub">{sub}</div>}
    </div>
  );
}

// ── Status Badge ───────────────────────────────────────────────────

function StatusBadge({ status }) {
  return <span className={`cm-status-badge cm-status-badge--${status}`}>{status}</span>;
}

// ── Ranking List ───────────────────────────────────────────────────

function RankingList({ items, nameKey, countKey, subKey, emptyText = 'No data available' }) {
  if (!items || items.length === 0) {
    return <div className="cm-admin-panel__empty">{emptyText}</div>;
  }

  return (
    <ul className="cm-ranking-list">
      {items.map((item, index) => (
        <li key={item[nameKey] || index} className="cm-ranking-item">
          <span className={`cm-ranking-item__rank ${index < 3 ? `cm-ranking-item__rank--${index + 1}` : ''}`}>
            {index + 1}
          </span>
          <div className="cm-ranking-item__info">
            <div className="cm-ranking-item__name">{item[nameKey] || '—'}</div>
            {subKey && <div className="cm-ranking-item__sub">{item[subKey]}</div>}
          </div>
          <span className="cm-ranking-item__count">{formatCount(item[countKey])}</span>
        </li>
      ))}
    </ul>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── OVERVIEW TAB ──────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function OverviewTab() {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, summary: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboardMetrics({ signal: controller.signal })
      .then((summary) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, summary, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, summary: null, error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey]);

  if (state.key !== reloadKey) return <MetricSkeleton count={6} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const { summary } = state;

  const statusBreakdown = [
    { status: 'PENDING', label: 'awaiting fulfilment', count: summary.pendingOrders },
    { status: 'DELIVERED', label: 'completed', count: summary.completedOrders },
    { status: 'CANCELLED', label: 'cancelled', count: summary.cancelledOrders },
  ];

  const revenueSeries = summary.monthlyRevenueSeries ?? [];
  const maxRevenue = Math.max(1, ...revenueSeries.map((p) => Number(p.revenue) || 0));

  return (
    <>
      <div className="cm-metrics">
        <MetricCard label="Customers" value={formatCount(summary.totalCustomers)} iconVariant="primary">
          {TAB_ICONS.users}
        </MetricCard>
        <MetricCard label="Approved Brands" value={formatCount(summary.approvedBrands)} iconVariant="accent">
          {TAB_ICONS.store}
        </MetricCard>
        <MetricCard label="Pending Brand Applications" value={formatCount(summary.pendingBrandApplications)} iconVariant="warning">
          {TAB_ICONS.store}
        </MetricCard>
        <MetricCard label="Published Products" value={formatCount(summary.publishedProducts)} sub={`${formatCount(summary.pendingProducts)} pending approval`} iconVariant="info">
          {TAB_ICONS.package}
        </MetricCard>
        <MetricCard label="Total Orders" value={formatCount(summary.totalOrders)} sub={`${formatCount(summary.pendingOrders)} in fulfilment`} iconVariant="warning">
          {TAB_ICONS.truck}
        </MetricCard>
        <MetricCard label="Gross Revenue" value={`₹${formatPrice(summary.grossRevenue)}`} sub={`This month ₹${formatPrice(summary.monthlyRevenue)}`} iconVariant="success">
          {TAB_ICONS.chart}
        </MetricCard>
      </div>

      <div className="cm-admin-grid-2">
        <div className="cm-admin-panel">
          <div className="cm-admin-panel__header">
            <h3 className="cm-admin-panel__title">Revenue (last 6 months)</h3>
          </div>
          <div className="cm-admin-panel__body">
            {revenueSeries.length === 0 ? (
              <div className="cm-admin-panel__empty">No paid revenue yet</div>
            ) : (
              <div className="cm-admin-bars">
                {revenueSeries.map((point) => (
                  <div key={point.month} className="cm-admin-bars__item">
                    <div className="cm-admin-bars__value">₹{formatPrice(point.revenue)}</div>
                    <div className="cm-admin-bars__track">
                      <div
                        className="cm-admin-bars__fill"
                        style={{ height: `${Math.max(4, (Number(point.revenue) / maxRevenue) * 100)}%` }}
                      />
                    </div>
                    <div className="cm-admin-bars__label">{point.month}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="cm-admin-panel">
          <div className="cm-admin-panel__header">
            <h3 className="cm-admin-panel__title">Order Status</h3>
          </div>
          <div className="cm-admin-panel__body">
            <div className="cm-order-status-grid">
              {statusBreakdown.map((s) => (
                <div key={s.status} className="cm-order-status-card">
                  <span className={`cm-order-status-card__dot cm-order-status-card__dot--${s.status}`} />
                  <div className="cm-order-status-card__info">
                    <div className="cm-order-status-card__count">{formatCount(s.count)}</div>
                    <div className="cm-order-status-card__name">{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Recent Administrative Activity</h3>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {(!summary.recentActivity || summary.recentActivity.length === 0) ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.history}</div>
              No recorded actions yet
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead>
                  <tr><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th><th>When</th></tr>
                </thead>
                <tbody>
                  {summary.recentActivity.map((entry) => (
                    <tr key={entry.id}>
                      <td>{entry.actorEmail || 'System'}</td>
                      <td><StatusBadge status={entry.action} /></td>
                      <td>{entry.entityType}{entry.entityId ? ` #${entry.entityId}` : ''}</td>
                      <td style={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.details || '—'}</td>
                      <td>{formatDateTime(entry.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── PRODUCTS TAB ──────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

const PRODUCT_FIELDS = ['name', 'sku', 'description', 'basePrice', 'thumbnailUrl', 'categoryId'];

function productReducer(state, action) {
  switch (action.type) {
    case 'LOAD_START': return { ...state, loading: true, error: null };
    case 'LOAD_SUCCESS': return { ...state, loading: false, products: action.payload };
    case 'LOAD_ERROR': return { ...state, loading: false, error: action.payload };
    case 'SET_FORM': return { ...state, form: action.payload };
    case 'CLOSE_FORM': return { ...state, form: null, formError: null, formFieldErrors: {}, saving: false };
    case 'FORM_SAVING': return { ...state, saving: true, formError: null };
    case 'FORM_ERROR': return { ...state, saving: false, formError: action.payload, formFieldErrors: action.fieldErrors || {} };
    case 'SET_CONFIRM': return { ...state, confirm: action.payload };
    case 'CLOSE_CONFIRM': return { ...state, confirm: null };
    case 'SET_VARIANTS': return { ...state, variants: action.payload };
    case 'CLOSE_VARIANTS': return { ...state, variants: null, variantForm: null };
    case 'SET_VARIANT_FORM': return { ...state, variantForm: action.payload };
    case 'CLOSE_VARIANT_FORM': return { ...state, variantForm: null };
    default: return state;
  }
}

function ProductsTab({ categories, toast }) {
  const [state, dispatch] = useReducer(productReducer, {
    products: [], loading: true, error: null, form: null,
    formError: null, formFieldErrors: {}, saving: false, confirm: null,
    variants: null, variantForm: null,
  });
  const [productFilter, setProductFilter] = useState('');
  const mountedRef = useRef(true);

  const loadProducts = useCallback(async (signal) => {
    dispatch({ type: 'LOAD_START' });
    try {
      const data = await fetchAllProducts({ signal });
      if (mountedRef.current) dispatch({ type: 'LOAD_SUCCESS', payload: data });
    } catch (err) {
      if (err?.name !== 'CanceledError' && mountedRef.current) {
        dispatch({ type: 'LOAD_ERROR', payload: getApiErrorMessage(err) });
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => { mountedRef.current = false; controller.abort(); };
  }, [loadProducts]);

  const openCreate = () => dispatch({
    type: 'SET_FORM',
    payload: { mode: 'create', name: '', sku: '', description: '', basePrice: '', thumbnailUrl: '', categoryId: '', customizable: true },
  });

  const openEdit = (product) => dispatch({
    type: 'SET_FORM',
    payload: {
      mode: 'edit', id: product.id,
      name: product.name || '', sku: product.sku || '', description: product.description || '',
      basePrice: product.basePrice ?? '', thumbnailUrl: product.thumbnailUrl || '',
      categoryId: product.categoryId ?? '', customizable: product.customizable ?? true,
    },
  });

  const handleSave = async (formData) => {
    dispatch({ type: 'FORM_SAVING' });
    try {
      const payload = {
        name: formData.name, description: formData.description || null,
        sku: formData.sku,
        basePrice: Number(formData.basePrice), thumbnailUrl: formData.thumbnailUrl || null,
        categoryId: Number(formData.categoryId), customizable: formData.customizable,
      };
      if (formData.mode === 'edit') {
        await updateProduct(formData.id, payload);
        toast('success', 'Product updated successfully');
      } else {
        await createProduct(payload);
        toast('success', 'Product created successfully');
      }
      dispatch({ type: 'CLOSE_FORM' });
      loadProducts();
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err, PRODUCT_FIELDS);
      dispatch({ type: 'FORM_ERROR', payload: getApiErrorMessage(err), fieldErrors });
    }
  };

  const handleDeactivate = async (productId) => {
    dispatch({ type: 'CLOSE_CONFIRM' });
    try {
      await deactivateProduct(productId);
      toast('success', 'Product removed from the marketplace');
      loadProducts();
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  const handleRestore = async (product) => {
    try {
      await restoreProduct(product.id);
      toast('success', `${product.name} restored`);
      loadProducts();
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  const handlePublish = async (product) => {
    try {
      await publishProduct(product.id);
      toast('success', `${product.name} published to the marketplace`);
      loadProducts();
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  const openVariants = async (product) => {
    try {
      const variants = await fetchProductVariants(product.id);
      dispatch({ type: 'SET_VARIANTS', payload: { product, list: variants } });
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  const handleSaveVariant = async (formData) => {
    try {
      const payload = {
        sku: formData.sku,
        color: formData.color || null, size: formData.size || null,
        price: Number(formData.price), stock: Number(formData.stock),
        imageUrl: formData.imageUrl || null,
      };
      if (formData.mode === 'edit') {
        await updateProductVariant(state.variants.product.id, formData.id, payload);
        toast('success', 'Variant updated');
      } else {
        await createProductVariant(state.variants.product.id, payload);
        toast('success', 'Variant created');
      }
      dispatch({ type: 'CLOSE_VARIANT_FORM' });
      const updated = await fetchProductVariants(state.variants.product.id);
      dispatch({ type: 'SET_VARIANTS', payload: { product: state.variants.product, list: updated } });
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  if (state.loading) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => loadProducts()} />;

  const visibleProducts = productFilter
    ? state.products.filter((p) => p.status === productFilter)
    : state.products;

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">All Products ({visibleProducts.length})</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              aria-label="Filter products by status"
              className="cm-admin-filter__select"
              style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--cm-line-strong)', background: 'var(--cm-surface)', color: 'var(--cm-ink)' }}
            >
              <option value="">All statuses</option>
              {PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <Button variant="primary" size="sm" onClick={openCreate}>+ Add Product</Button>
          </div>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {visibleProducts.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.package}</div>
              No products found
            </div>
          ) : (
            <div className="cm-admin-products">
              {visibleProducts.map((p) => {
                const image = p.thumbnailUrl
                  || p.images?.find((img) => img.primary)?.imageUrl
                  || p.images?.[0]?.imageUrl
                  || null;
                return (
                  <article key={p.id} className="cm-admin-product-card">
                    <div className="cm-admin-product-card__media">
                      {image ? (
                        <img src={image} alt={p.name} loading="lazy" />
                      ) : (
                        <div className="cm-admin-product-card__placeholder" aria-hidden="true">{TAB_ICONS.package}</div>
                      )}
                      <span className="cm-admin-product-card__status"><StatusBadge status={p.status} /></span>
                    </div>
                    <div className="cm-admin-product-card__body">
                      <h4 className="cm-admin-product-card__name">{p.name}</h4>
                      <div className="cm-admin-product-card__meta">
                        <span>{p.categoryName || 'Uncategorised'}</span>
                        <span>SKU {p.sku}</span>
                      </div>
                      <div className="cm-admin-product-card__price">₹{formatPrice(p.basePrice)}</div>
                      <div className="cm-admin-product-card__actions">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => openVariants(p)}>Variants</Button>
                        {(p.status === 'APPROVED' || p.status === 'UNPUBLISHED') && (
                          <Button variant="ghost" size="sm" onClick={() => handlePublish(p)}>Publish</Button>
                        )}
                        {p.status === 'PUBLISHED' && (
                          <Button variant="ghost" size="sm" onClick={() => dispatch({
                            type: 'SET_CONFIRM',
                            payload: { id: p.id, name: p.name },
                          })}>Unpublish</Button>
                        )}
                        {p.status === 'SUSPENDED' && (
                          <Button variant="ghost" size="sm" onClick={() => handleRestore(p)}>Restore</Button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {state.form && (
        <ProductFormDialog
          form={state.form}
          categories={categories}
          saving={state.saving}
          formError={state.formError}
          fieldErrors={state.formFieldErrors}
          onSave={handleSave}
          onClose={() => dispatch({ type: 'CLOSE_FORM' })}
        />
      )}

      {state.confirm && (
        <ConfirmDialog
          title="Deactivate Product"
          message={`Are you sure you want to deactivate "${state.confirm.name}"? It will be hidden from the marketplace.`}
          confirmLabel="Deactivate"
          onConfirm={() => handleDeactivate(state.confirm.id)}
          onClose={() => dispatch({ type: 'CLOSE_CONFIRM' })}
        />
      )}

      {state.variants && (
        <Dialog title={`Variants — ${state.variants.product.name}`} onClose={() => dispatch({ type: 'CLOSE_VARIANTS' })}>
          <div style={{ marginBottom: 14 }}>
            <Button variant="primary" size="sm" onClick={() => dispatch({
              type: 'SET_VARIANT_FORM',
              payload: { mode: 'create', sku: '', color: '', size: '', price: '', stock: '', imageUrl: '' },
            })}>+ Add Variant</Button>
          </div>
          {state.variants.list.length === 0 ? (
            <div className="cm-admin-panel__empty">No variants</div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead><tr><th>Color</th><th>Size</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                <tbody>
                  {state.variants.list.map((v) => (
                    <tr key={v.id}>
                      <td>{v.color || '—'}</td>
                      <td>{v.size || '—'}</td>
                      <td>₹{formatPrice(v.price)}</td>
                      <td>{formatCount(v.stock)}</td>
                      <td>
                        <Button variant="ghost" size="sm" onClick={() => dispatch({
                          type: 'SET_VARIANT_FORM',
                          payload: { mode: 'edit', id: v.id, stock: v.stock ?? '' },
                        })}>Edit</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {state.variantForm && (
            <VariantFormInline form={state.variantForm} onSave={handleSaveVariant} onClose={() => dispatch({ type: 'CLOSE_VARIANT_FORM' })} />
          )}
        </Dialog>
      )}
    </>
  );
}

function ProductFormDialog({ form, categories, saving, formError, fieldErrors, onSave, onClose }) {
  const [data, setData] = useState(form);
  const set = (key, value) => setData((prev) => ({ ...prev, [key]: value }));

  return (
    <Dialog title={form.mode === 'edit' ? 'Edit Product' : 'Create Product'} eyebrow="Product Management" onClose={onClose}>
      {formError && <div className="cm-admin-form__error">{formError}</div>}
      <form className="cm-admin-form" onSubmit={(e) => { e.preventDefault(); onSave(data); }}>
        <div className="cm-admin-field">
          <label htmlFor="pf-name">Name *</label>
          <input id="pf-name" value={data.name} onChange={(e) => set('name', e.target.value)} required maxLength={255} />
          {fieldErrors.name && <span className="cm-admin-field__error">{fieldErrors.name}</span>}
        </div>
        <div className="cm-admin-field">
          <label htmlFor="pf-sku">SKU *</label>
          <input id="pf-sku" value={data.sku} onChange={(e) => set('sku', e.target.value)} required maxLength={100} />
          {fieldErrors.sku && <span className="cm-admin-field__error">{fieldErrors.sku}</span>}
        </div>
        <div className="cm-admin-field">
          <label htmlFor="pf-desc">Description</label>
          <textarea id="pf-desc" value={data.description} onChange={(e) => set('description', e.target.value)} maxLength={1000} />
        </div>
        <div className="cm-admin-form__row">
          <div className="cm-admin-field">
            <label htmlFor="pf-price">Base Price (₹) *</label>
            <input id="pf-price" type="number" step="0.01" min="0" value={data.basePrice} onChange={(e) => set('basePrice', e.target.value)} required />
            {fieldErrors.basePrice && <span className="cm-admin-field__error">{fieldErrors.basePrice}</span>}
          </div>
          <div className="cm-admin-field">
            <label htmlFor="pf-cat">Category *</label>
            <select id="pf-cat" value={data.categoryId} onChange={(e) => set('categoryId', e.target.value)} required>
              <option value="">Select category…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.active === false ? ' (inactive)' : ''}</option>)}
            </select>
            {fieldErrors.categoryId && <span className="cm-admin-field__error">{fieldErrors.categoryId}</span>}
          </div>
        </div>
        <div className="cm-admin-field">
          <label htmlFor="pf-img">Image URL</label>
          <input id="pf-img" value={data.thumbnailUrl} onChange={(e) => set('thumbnailUrl', e.target.value)} maxLength={2048} />
          {data.thumbnailUrl?.trim() && (
            <div className="cm-admin-field__preview">
              <img src={data.thumbnailUrl.trim()} alt="Product preview" onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }} />
            </div>
          )}
          <details className="cm-admin-ai">
            <summary>Generate image with AI…</summary>
            <AiImagePanel
              approveLabel="Use as product image"
              maxUrlLength={2048}
              disabled={saving}
              onApprove={(url) => set('thumbnailUrl', url)}
            />
          </details>
        </div>
        <div className="cm-admin-form__row">
          <div className="cm-admin-field">
            <label className="cm-admin-field__checkbox">
              <input type="checkbox" checked={data.customizable} onChange={(e) => set('customizable', e.target.checked)} />
              Customizable
            </label>
          </div>
        </div>
        <div className="cm-admin-form__actions">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" size="sm" type="submit" disabled={saving}>
            {saving ? 'Saving…' : form.mode === 'edit' ? 'Update Product' : 'Create Product'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function VariantFormInline({ form, onSave, onClose }) {
  const [data, setData] = useState(form);
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setData((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(data);
    setSaving(false);
  };

  return (
    <form className="cm-admin-form" onSubmit={handleSubmit} style={{ marginTop: 18, padding: '16px', background: 'var(--cm-surface-alt)', borderRadius: 'var(--cm-radius-sm)' }}>
      <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>{form.mode === 'edit' ? 'Edit Variant' : 'New Variant'}</div>
      {form.mode === 'create' && (
        <>
          <div className="cm-admin-field">
            <label htmlFor="vf-sku">SKU *</label>
            <input id="vf-sku" value={data.sku} onChange={(e) => set('sku', e.target.value)} required maxLength={100} />
          </div>
          <div className="cm-admin-form__row">
            <div className="cm-admin-field">
              <label htmlFor="vf-color">Color</label>
              <input id="vf-color" value={data.color} onChange={(e) => set('color', e.target.value)} maxLength={50} />
            </div>
            <div className="cm-admin-field">
              <label htmlFor="vf-size">Size</label>
              <input id="vf-size" value={data.size} onChange={(e) => set('size', e.target.value)} maxLength={50} />
            </div>
          </div>
          <div className="cm-admin-field">
            <label htmlFor="vf-price">Price (₹)</label>
            <input id="vf-price" type="number" step="0.01" min="0" value={data.price} onChange={(e) => set('price', e.target.value)} />
          </div>
          <div className="cm-admin-field">
            <label htmlFor="vf-img">Image URL</label>
            <input id="vf-img" value={data.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} maxLength={500} />
          </div>
        </>
      )}
      <div className="cm-admin-field">
        <label htmlFor="vf-stock">Stock *</label>
        <input id="vf-stock" type="number" min="0" value={data.stock} onChange={(e) => set('stock', e.target.value)} required />
      </div>
      <div className="cm-admin-form__actions">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="primary" size="sm" type="submit" disabled={saving}>
          {saving ? 'Saving…' : form.mode === 'edit' ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── CATEGORIES TAB ────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

const CATEGORY_FIELDS = ['name', 'description', 'imageUrl'];

function CategoriesTab({ categories, onReload, toast }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirm, setConfirm] = useState(null);

  const openCreate = () => {
    setForm({ mode: 'create', name: '', description: '', imageUrl: '' });
    setFormError(null);
    setFieldErrors({});
  };

  const openEdit = (cat) => {
    setForm({ mode: 'edit', id: cat.id, name: cat.name || '', description: cat.description || '', imageUrl: cat.imageUrl || '' });
    setFormError(null);
    setFieldErrors({});
  };

  const handleSave = async (data) => {
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const payload = { name: data.name, description: data.description || null, imageUrl: data.imageUrl || null };
      if (data.mode === 'edit') {
        await updateCategory(data.id, payload);
        toast('success', 'Category updated');
      } else {
        await createCategory(payload);
        toast('success', 'Category created');
      }
      setForm(null);
      onReload();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
      setFieldErrors(getApiFieldErrors(err, CATEGORY_FIELDS));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id) => {
    setConfirm(null);
    try {
      await deactivateCategory(id);
      toast('success', 'Category deactivated');
      onReload();
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Categories ({categories.length})</h3>
          <Button variant="primary" size="sm" onClick={openCreate}>+ Add Category</Button>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {categories.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.tag}</div>
              No categories found
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead><tr><th>ID</th><th>Name</th><th>Description</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{c.name}</td>
                      <td style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.description || '—'}</td>
                      <td><StatusBadge status={c.active ? 'active' : 'inactive'} /></td>
                      <td>{formatDateTime(c.createdAt)}</td>
                      <td>
                        <span style={{ display: 'flex', gap: 6 }}>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>Edit</Button>
                          {c.active && (
                            <Button variant="ghost" size="sm" onClick={() => setConfirm(c)}>Deactivate</Button>
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {form && (
        <Dialog title={form.mode === 'edit' ? 'Edit Category' : 'Create Category'} eyebrow="Category Management" onClose={() => setForm(null)}>
          {formError && <div className="cm-admin-form__error">{formError}</div>}
          <CategoryForm form={form} saving={saving} fieldErrors={fieldErrors} onSave={handleSave} onClose={() => setForm(null)} />
        </Dialog>
      )}

      {confirm && (
        <ConfirmDialog
          title="Deactivate Category"
          message={`Are you sure you want to deactivate "${confirm.name}"? Products in this category may become inaccessible.`}
          confirmLabel="Deactivate"
          onConfirm={() => handleDeactivate(confirm.id)}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}

function CategoryForm({ form, saving, fieldErrors, onSave, onClose }) {
  const [data, setData] = useState(form);
  const set = (key, value) => setData((prev) => ({ ...prev, [key]: value }));

  return (
    <form className="cm-admin-form" onSubmit={(e) => { e.preventDefault(); onSave(data); }}>
      <div className="cm-admin-field">
        <label htmlFor="cf-name">Name *</label>
        <input id="cf-name" value={data.name} onChange={(e) => set('name', e.target.value)} required maxLength={100} />
        {fieldErrors.name && <span className="cm-admin-field__error">{fieldErrors.name}</span>}
      </div>
      <div className="cm-admin-field">
        <label htmlFor="cf-desc">Description</label>
        <textarea id="cf-desc" value={data.description} onChange={(e) => set('description', e.target.value)} maxLength={500} />
      </div>
      <div className="cm-admin-field">
        <label htmlFor="cf-img">Image URL</label>
        <input id="cf-img" value={data.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} maxLength={2048} />
      </div>
      <div className="cm-admin-form__actions">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="primary" size="sm" type="submit" disabled={saving}>
          {saving ? 'Saving…' : form.mode === 'edit' ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── ORDERS TAB ────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function OrdersTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [filterStatus, setFilterStatus] = useState('');
  const [state, setState] = useState({ key: null, orders: [], error: null });
  const [statusUpdate, setStatusUpdate] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const requestKey = `${reloadKey}:${filterStatus}`;
    const controller = new AbortController();
    fetchAdminOrders({ status: filterStatus || undefined, signal: controller.signal })
      .then((orders) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, orders, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, orders: [], error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey, filterStatus]);

  const handleStatusUpdate = async () => {
    if (!statusUpdate) return;
    setUpdating(true);
    try {
      await updateOrderStatus(statusUpdate.orderId, statusUpdate.newStatus);
      toast('success', `Order #${statusUpdate.orderId} status updated to ${statusUpdate.newStatus}`);
      setStatusUpdate(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  if (state.key !== `${reloadKey}:${filterStatus}`) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const orders = state.orders;

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Orders ({orders.length})</h3>
          <div className="cm-admin-filter">
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} aria-label="Filter by order status">
              <option value="">All Statuses</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {orders.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.truck}</div>
              No orders found{filterStatus ? ` with status "${filterStatus}"` : ''}
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead>
                  <tr>
                    <th>Order #</th><th>User</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td>{o.userId}</td>
                      <td>{o.items?.length ?? 0}</td>
                      <td>₹{formatPrice(o.totalAmount)}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td>{formatDateTime(o.createdAt)}</td>
                      <td>
                        <select
                          value=""
                          aria-label={`Change status for order ${o.id}`}
                          onChange={(e) => {
                            if (e.target.value) {
                              setStatusUpdate({ orderId: o.id, currentStatus: o.status, newStatus: e.target.value });
                            }
                          }}
                          style={{ padding: '4px 8px', fontSize: '0.78rem', borderRadius: 6, border: '1px solid var(--cm-line-strong)', background: 'var(--cm-surface)', color: 'var(--cm-ink)' }}
                        >
                          <option value="">Update…</option>
                          {ORDER_STATUSES.filter((s) => s !== o.status).map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {statusUpdate && (
        <ConfirmDialog
          title="Update Order Status"
          message={`Change order #${statusUpdate.orderId} from "${statusUpdate.currentStatus}" to "${statusUpdate.newStatus}"?`}
          confirmLabel="Update Status"
          variant="primary"
          loading={updating}
          onConfirm={handleStatusUpdate}
          onClose={() => setStatusUpdate(null)}
        />
      )}
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── USERS TAB ─────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function UsersTab() {
  const [reloadKey, setReloadKey] = useState(0);
  const [pageNum, setPageNum] = useState(0);
  const [state, setState] = useState({ key: null, page: null, error: null });

  useEffect(() => {
    const requestKey = `${reloadKey}:${pageNum}`;
    const controller = new AbortController();
    fetchAdminUsers({ page: pageNum, size: 10, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, page: data, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, page: null, error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey, pageNum]);

  if (state.key !== `${reloadKey}:${pageNum}`) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const page = state.page || { content: [], number: 0, totalPages: 0, totalElements: 0 };
  const users = page.content || [];

  return (
    <div className="cm-admin-panel">
      <div className="cm-admin-panel__header">
        <h3 className="cm-admin-panel__title">Users ({formatCount(page.totalElements)})</h3>
      </div>
      <div className="cm-admin-panel__body cm-admin-panel__body--flush">
        {users.length === 0 ? (
          <div className="cm-admin-panel__empty">
            <div className="cm-admin-panel__empty-icon">{TAB_ICONS.users}</div>
            No users found
          </div>
        ) : (
          <div className="cm-admin-table-wrap">
            <table className="cm-admin-table">
              <thead>
                <tr>
                  <th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td><StatusBadge status={u.role} /></td>
                    <td>{formatDateTime(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {page.totalPages > 1 && (
        <div className="cm-admin-pagination">
          <span className="cm-admin-pagination__info">
            Page {page.number + 1} of {page.totalPages}
          </span>
          <button
            type="button"
            className="cm-admin-pagination__btn"
            disabled={page.number <= 0}
            onClick={() => setPageNum((n) => Math.max(0, n - 1))}
          >
            ← Previous
          </button>
          <button
            type="button"
            className="cm-admin-pagination__btn"
            disabled={page.number >= page.totalPages - 1}
            onClick={() => setPageNum((n) => n + 1)}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── ANALYTICS TAB ─────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function AnalyticsTab() {
  const [days, setDays] = useState(30);
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    const requestKey = `${days}:${reloadKey}`;
    const controller = new AbortController();
    fetchPlatformAnalytics({ days, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, data, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, data: null, error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [days, reloadKey]);

  if (state.key !== `${days}:${reloadKey}`) return <MetricSkeleton count={6} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const data = state.data;
  const series = data.monthly ?? [];
  const maxRevenue = Math.max(1, ...series.map((p) => Number(p.revenue) || 0));

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Sales Analytics</h3>
          <div className="cm-admin-filter">
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Analytics window">
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last 365 days</option>
            </select>
          </div>
        </div>
        <div className="cm-admin-panel__body">
          <p style={{ margin: 0, color: 'var(--cm-ink-soft)' }}>
            Revenue counts only paid order states (confirmed, processing, shipped, delivered).
            Failed and unpaid orders are excluded.
          </p>
        </div>
      </div>

      <div className="cm-metrics">
        <MetricCard label="Gross Sales" value={`₹${formatPrice(data.grossSales)}`} iconVariant="primary">{TAB_ICONS.chart}</MetricCard>
        <MetricCard label="Paid Orders" value={formatCount(data.orders)} iconVariant="warning">{TAB_ICONS.truck}</MetricCard>
        <MetricCard label="Average Order Value" value={`₹${formatPrice(data.averageOrderValue)}`} iconVariant="accent">{TAB_ICONS.card}</MetricCard>
        <MetricCard label="Customers" value={formatCount(data.totalCustomers)} iconVariant="info">{TAB_ICONS.users}</MetricCard>
        <MetricCard label="Approved Brands" value={formatCount(data.totalBrands)} iconVariant="success">{TAB_ICONS.store}</MetricCard>
        <MetricCard label="Published Products" value={formatCount(data.activeProducts)} iconVariant="primary">{TAB_ICONS.package}</MetricCard>
      </div>

      <div className="cm-admin-grid-2">
        <div className="cm-admin-panel">
          <div className="cm-admin-panel__header">
            <h3 className="cm-admin-panel__title">Revenue Trend</h3>
          </div>
          <div className="cm-admin-panel__body">
            {series.length === 0 ? (
              <div className="cm-admin-panel__empty">No paid revenue in this window</div>
            ) : (
              <div className="cm-admin-bars">
                {series.map((point) => (
                  <div key={point.month} className="cm-admin-bars__item">
                    <div className="cm-admin-bars__value">₹{formatPrice(point.revenue)}</div>
                    <div className="cm-admin-bars__track">
                      <div className="cm-admin-bars__fill" style={{ height: `${Math.max(4, (Number(point.revenue) / maxRevenue) * 100)}%` }} />
                    </div>
                    <div className="cm-admin-bars__label">{point.month}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="cm-admin-panel">
          <div className="cm-admin-panel__header">
            <h3 className="cm-admin-panel__title">Top Products</h3>
          </div>
          <div className="cm-admin-panel__body">
            <RankingList items={data.topProducts} nameKey="productName" countKey="units" subKey="revenue" emptyText="No sales in this window" />
          </div>
        </div>
      </div>
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── REASON DIALOG ─────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function ReasonDialog({ title, message, confirmLabel = 'Confirm', variant = 'danger', loading = false, onConfirm, onClose, suggestion }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);

  const submit = () => {
    if (!reason.trim()) {
      setError('A reason is required.');
      return;
    }
    onConfirm(reason.trim());
  };

  const applySuggestion = () => {
    if (!suggestion) return;
    setReason(suggestion());
    setError(null);
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <p className="cm-confirm-body">{message}</p>
      {error && <div className="cm-admin-form__error">{error}</div>}
      <div className="cm-admin-field">
        <label htmlFor="reason-input">Reason *</label>
        <textarea id="reason-input" value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} />
        {suggestion && (
          <div className="cm-admin-suggest">
            <Button variant="ghost" size="sm" onClick={applySuggestion} disabled={loading}>
              Use AI suggestion
            </Button>
            <span className="cm-admin-suggest__note">Drafted from the submitted details — review before rejecting.</span>
          </div>
        )}
      </div>
      <div className="cm-confirm-actions">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant={variant} size="sm" onClick={submit} disabled={loading}>
          {loading ? 'Processing…' : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}

function suggestBrandRejectionReason(brand) {
  const gaps = [];
  if (!brand.websiteUrl?.trim()) gaps.push('a verifiable website or portfolio link');
  if (!brand.businessRegistrationInfo?.trim()) gaps.push('business registration details (GSTIN or equivalent)');
  if (!brand.description?.trim() || brand.description.trim().length < 40) gaps.push('a fuller brand description');
  if (!brand.contactNumber?.trim()) gaps.push('a contact number');
  const detail = gaps.length > 0
    ? `Please add ${gaps.join(', ')} to your application.`
    : 'Some details could not be verified against platform requirements.';
  return `Thank you for applying to sell on ProductVerse. ${detail} Once updated, resubmit your application and our team will review it again.`;
}

function suggestProductRejectionReason(product) {
  const gaps = [];
  if (!product.description?.trim()) gaps.push('a clear product description');
  if (!product.thumbnailUrl?.trim() && !(product.images?.length > 0)) gaps.push('a product image');
  if (product.basePrice !== undefined && product.basePrice !== null && Number(product.basePrice) <= 0) gaps.push('a valid base price');
  const detail = gaps.length > 0
    ? `Please add ${gaps.join(', ')}.`
    : 'Some information does not meet the marketplace listing guidelines.';
  return `The product "${product.name}" needs changes before it can be approved. ${detail} Update the listing and resubmit it for review.`;
}

// ══════════════════════════════════════════════════════════════════════
// ── BRAND APPLICATIONS TAB ────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function BrandApplicationsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, brands: [], error: null });
  const [detail, setDetail] = useState(null);
  const [decision, setDecision] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminBrands({ size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({
          key: reloadKey,
          brands: page.content.filter((b) => b.status === 'PENDING' || b.status === 'UNDER_REVIEW'),
          error: null,
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, brands: [], error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey]);

  const handleApprove = async (brand) => {
    setBusy(true);
    try {
      await approveBrand(brand.id);
      toast('success', `${brand.brandName} approved`);
      setDetail(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (reason) => {
    if (!decision) return;
    setBusy(true);
    try {
      await rejectBrand(decision.id, reason);
      toast('success', `${decision.brandName} rejected`);
      setDecision(null);
      setDetail(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (state.key !== reloadKey) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Pending Brand Applications ({state.brands.length})</h3>
          <Button variant="ghost" size="sm" onClick={() => setReloadKey((k) => k + 1)}>Refresh</Button>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {state.brands.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.store}</div>
              No pending brand applications
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead>
                  <tr><th>Brand</th><th>Owner</th><th>Email</th><th>Category</th><th>Submitted</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {state.brands.map((brand) => (
                    <tr key={brand.id}>
                      <td>{brand.brandName}</td>
                      <td>{brand.ownerName}</td>
                      <td>{brand.businessEmail}</td>
                      <td>{brand.brandCategory || '—'}</td>
                      <td>{formatDateTime(brand.submittedAt || brand.createdAt)}</td>
                      <td><StatusBadge status={brand.status} /></td>
                      <td>
                        <span style={{ display: 'flex', gap: 6 }}>
                          <Button variant="ghost" size="sm" onClick={() => setDetail(brand)}>Review</Button>
                          <Button variant="primary" size="sm" onClick={() => handleApprove(brand)} disabled={busy}>Approve</Button>
                          <Button variant="ghost" size="sm" onClick={() => setDecision(brand)}>Reject</Button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {detail && (
        <Dialog title={detail.brandName} eyebrow="Brand Application" onClose={() => setDetail(null)}>
          <dl className="cm-admin-detail-list">
            <dt>Owner</dt><dd>{detail.ownerName}</dd>
            <dt>Business email</dt><dd>{detail.businessEmail}</dd>
            <dt>Contact</dt><dd>{detail.contactNumber || '—'}</dd>
            <dt>Category</dt><dd>{detail.brandCategory || '—'}</dd>
            <dt>Website</dt><dd>{detail.websiteUrl || '—'}</dd>
            <dt>Address</dt><dd>{detail.businessAddress || '—'}</dd>
            <dt>Registration</dt><dd>{detail.businessRegistrationInfo || '—'}</dd>
            <dt>Description</dt><dd>{detail.description || '—'}</dd>
            <dt>Status</dt><dd><StatusBadge status={detail.status} /></dd>
          </dl>
          <div className="cm-confirm-actions">
            <Button variant="ghost" size="sm" onClick={() => setDetail(null)}>Close</Button>
            <Button variant="primary" size="sm" onClick={() => handleApprove(detail)} disabled={busy}>Approve Application</Button>
          </div>
        </Dialog>
      )}

      {decision && (
        <ReasonDialog
          title="Reject Brand Application"
          message={`Reject ${decision.brandName}? The brand owner can correct the details and resubmit.`}
          confirmLabel="Reject Application"
          loading={busy}
          onConfirm={handleReject}
          onClose={() => setDecision(null)}
          suggestion={() => suggestBrandRejectionReason(decision)}
        />
      )}
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── BRANDS TAB ────────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function BrandsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [state, setState] = useState({ key: null, brands: [], error: null });
  const [history, setHistory] = useState(null);
  const [decision, setDecision] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const requestKey = `${reloadKey}:${status}:${search}`;
    const controller = new AbortController();
    fetchAdminBrands({ status: status || undefined, search: search || undefined, size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, brands: page.content, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, brands: [], error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey, status, search]);

  const openHistory = async (brand) => {
    try {
      const entries = await fetchBrandHistory(brand.id);
      setHistory({ brand, entries });
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  const handleSuspend = async (reason) => {
    if (!decision) return;
    setBusy(true);
    try {
      await suspendBrand(decision.id, reason);
      toast('success', `${decision.brandName} suspended`);
      setDecision(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReactivate = async (brand) => {
    try {
      await reactivateBrand(brand.id);
      toast('success', `${brand.brandName} reactivated`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  if (state.key !== `${reloadKey}:${status}:${search}`) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Brands ({state.brands.length})</h3>
          <div className="cm-admin-filter" style={{ display: 'flex', gap: 8 }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand, owner, email…"
              aria-label="Search brands"
              style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--cm-line-strong)', background: 'var(--cm-surface)', color: 'var(--cm-ink)' }}
            />
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter brands by status">
              <option value="">All statuses</option>
              {BRAND_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {state.brands.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.store}</div>
              No brands found
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead>
                  <tr><th>Brand</th><th>Owner</th><th>Email</th><th>Account</th><th>Status</th><th>Created</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {state.brands.map((brand) => (
                    <tr key={brand.id}>
                      <td>{brand.brandName}</td>
                      <td>{brand.ownerName}</td>
                      <td>{brand.businessEmail}</td>
                      <td><StatusBadge status={brand.accountStatus} /></td>
                      <td><StatusBadge status={brand.status} /></td>
                      <td>{formatDateTime(brand.createdAt)}</td>
                      <td>
                        <span style={{ display: 'flex', gap: 6 }}>
                          <Button variant="ghost" size="sm" onClick={() => openHistory(brand)}>History</Button>
                          {brand.status === 'APPROVED' && (
                            <Button variant="ghost" size="sm" onClick={() => setDecision(brand)}>Suspend</Button>
                          )}
                          {brand.status === 'SUSPENDED' && (
                            <Button variant="ghost" size="sm" onClick={() => handleReactivate(brand)}>Reactivate</Button>
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {history && (
        <Dialog title={`${history.brand.brandName} — Status History`} onClose={() => setHistory(null)}>
          {history.entries.length === 0 ? (
            <div className="cm-admin-panel__empty">No status changes recorded</div>
          ) : (
            <ul className="cm-admin-history">
              {history.entries.map((entry) => (
                <li key={entry.id} className="cm-admin-history__item">
                  <div className="cm-admin-history__meta">{formatDateTime(entry.createdAt)}</div>
                  <div className="cm-admin-history__change">
                    {entry.fromStatus || '—'} → <strong>{entry.toStatus}</strong>
                  </div>
                  {entry.reason && <div className="cm-admin-history__reason">{entry.reason}</div>}
                </li>
              ))}
            </ul>
          )}
        </Dialog>
      )}

      {decision && (
        <ReasonDialog
          title="Suspend Brand"
          message={`Suspend ${decision.brandName}? Existing orders are not cancelled automatically; the brand loses access to product publishing.`}
          confirmLabel="Suspend Brand"
          loading={busy}
          onConfirm={handleSuspend}
          onClose={() => setDecision(null)}
        />
      )}
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── PRODUCT APPROVALS TAB ─────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function ProductApprovalsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, products: [], error: null });
  const [decision, setDecision] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminProducts({ status: 'PENDING_APPROVAL', size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, products: page.content, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, products: [], error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey]);

  const handleApprove = async (product) => {
    try {
      await approveProduct(product.id);
      toast('success', `${product.name} approved`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  const handleReject = async (reason) => {
    if (!decision) return;
    setBusy(true);
    try {
      await rejectProduct(decision.id, reason);
      toast('success', `${decision.name} rejected`);
      setDecision(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSuspend = async (reason) => {
    if (!decision) return;
    setBusy(true);
    try {
      await suspendProduct(decision.id, reason);
      toast('success', `${decision.name} suspended`);
      setDecision(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (state.key !== reloadKey) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Products Awaiting Approval ({state.products.length})</h3>
          <Button variant="ghost" size="sm" onClick={() => setReloadKey((k) => k + 1)}>Refresh</Button>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {state.products.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.check}</div>
              No products pending approval
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead>
                  <tr><th>Product</th><th>Brand</th><th>SKU</th><th>Price</th><th>Submitted</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {state.products.map((product) => (
                    <tr key={product.id}>
                      <td>{product.name}</td>
                      <td>{product.brandName || '—'}</td>
                      <td>{product.sku}</td>
                      <td>₹{formatPrice(product.basePrice)}</td>
                      <td>{formatDateTime(product.submittedAt)}</td>
                      <td>
                        <span style={{ display: 'flex', gap: 6 }}>
                          <Button variant="primary" size="sm" onClick={() => handleApprove(product)}>Approve</Button>
                          <Button variant="ghost" size="sm" onClick={() => setDecision({ ...product, action: 'reject' })}>Reject</Button>
                          <Button variant="ghost" size="sm" onClick={() => setDecision({ ...product, action: 'suspend' })}>Suspend</Button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {decision && (
        <ReasonDialog
          title={decision.action === 'reject' ? 'Reject Product' : 'Suspend Product'}
          message={decision.action === 'reject'
            ? `Reject ${decision.name}? The brand can correct it and resubmit.`
            : `Suspend ${decision.name}? It will be removed from the marketplace.`}
          confirmLabel={decision.action === 'reject' ? 'Reject Product' : 'Suspend Product'}
          loading={busy}
          onConfirm={decision.action === 'reject' ? handleReject : handleSuspend}
          onClose={() => setDecision(null)}
          suggestion={decision.action === 'reject' ? () => suggestProductRejectionReason(decision) : undefined}
        />
      )}
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── PAYMENTS TAB ──────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function PaymentsTab() {
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('');
  const [state, setState] = useState({ key: null, page: null, error: null });

  useEffect(() => {
    const requestKey = `${reloadKey}:${status}`;
    const controller = new AbortController();
    fetchAdminPayments({ status: status || undefined, size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, page, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, page: null, error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey, status]);

  if (state.key !== `${reloadKey}:${status}`) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const payments = state.page?.content ?? [];

  return (
    <div className="cm-admin-panel">
      <div className="cm-admin-panel__header">
        <h3 className="cm-admin-panel__title">Payments ({formatCount(state.page?.totalElements ?? 0)})</h3>
        <div className="cm-admin-filter">
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter payments by status">
            <option value="">All statuses</option>
            {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="cm-admin-panel__body">
        <p style={{ marginTop: 0, color: 'var(--cm-ink-soft)' }}>
          Payment status is controlled exclusively by verified provider webhooks. Administrators cannot mark a transaction as paid manually.
        </p>
      </div>
      <div className="cm-admin-panel__body cm-admin-panel__body--flush">
        {payments.length === 0 ? (
          <div className="cm-admin-panel__empty">
            <div className="cm-admin-panel__empty-icon">{TAB_ICONS.card}</div>
            No payments recorded
          </div>
        ) : (
          <div className="cm-admin-table-wrap">
            <table className="cm-admin-table">
              <thead>
                <tr><th>ID</th><th>Order</th><th>Provider</th><th>Reference</th><th>Status</th><th>Amount</th><th>Created</th></tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.orderNumber ? `#${p.orderNumber}` : p.orderId}</td>
                    <td>{p.provider}</td>
                    <td>{p.providerReference || '—'}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>₹{formatPrice(p.amount)}</td>
                    <td>{formatDateTime(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── REPORTS TAB ───────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function ReportsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('OPEN');
  const [state, setState] = useState({ key: null, reports: [], error: null });
  const [decision, setDecision] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const requestKey = `${reloadKey}:${status}`;
    const controller = new AbortController();
    fetchAdminReports({ status: status || undefined, size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, reports: page.content, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, reports: [], error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey, status]);

  const handleResolve = async (note) => {
    if (!decision) return;
    setBusy(true);
    try {
      await resolveAdminReport(decision.report.id, decision.nextStatus, note);
      toast('success', `Report ${decision.nextStatus === 'ACTIONED' ? 'actioned' : 'dismissed'}`);
      setDecision(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (state.key !== `${reloadKey}:${status}`) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Content Reports ({state.reports.length})</h3>
          <div className="cm-admin-filter">
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter reports by status">
              <option value="">All statuses</option>
              {REPORT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {state.reports.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.flag}</div>
              No reports found
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead>
                  <tr><th>ID</th><th>Content</th><th>Reason</th><th>Details</th><th>Status</th><th>Reported</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {state.reports.map((report) => (
                    <tr key={report.id}>
                      <td>{report.id}</td>
                      <td>{report.contentType} #{report.contentId}</td>
                      <td>{report.reason}</td>
                      <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{report.details || '—'}</td>
                      <td><StatusBadge status={report.status} /></td>
                      <td>{formatDateTime(report.createdAt)}</td>
                      <td>
                        {report.status === 'OPEN' && (
                          <span style={{ display: 'flex', gap: 6 }}>
                            <Button variant="ghost" size="sm" onClick={() => setDecision({ report, nextStatus: 'ACTIONED' })}>Action</Button>
                            <Button variant="ghost" size="sm" onClick={() => setDecision({ report, nextStatus: 'DISMISSED' })}>Dismiss</Button>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {decision && (
        <ReasonDialog
          title={decision.nextStatus === 'ACTIONED' ? 'Action Report' : 'Dismiss Report'}
          message={`Report #${decision.report.id} on ${decision.report.contentType} #${decision.report.contentId}.`}
          confirmLabel={decision.nextStatus === 'ACTIONED' ? 'Record Action' : 'Dismiss Report'}
          variant={decision.nextStatus === 'ACTIONED' ? 'danger' : 'primary'}
          loading={busy}
          onConfirm={handleResolve}
          onClose={() => setDecision(null)}
        />
      )}
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── REVIEWS MODERATION TAB ────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function ReviewsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [rating, setRating] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [state, setState] = useState({ key: null, reviews: [], error: null });
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const requestKey = `${reloadKey}:${rating}:${search}`;
    const controller = new AbortController();
    fetchAdminReviews({
      rating: rating || undefined,
      search: search || undefined,
      size: 100,
      signal: controller.signal,
    })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, reviews: page.content, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, reviews: [], error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey, rating, search]);

  const handleRemove = async () => {
    if (!confirming) return;
    setBusy(true);
    try {
      await removeAdminReview(confirming.id);
      toast('success', `Review #${confirming.id} removed`);
      setConfirming(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (state.key !== `${reloadKey}:${rating}:${search}`) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <>
      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Product Reviews ({state.reviews.length})</h3>
          <form
            className="cm-admin-filter"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(searchInput.trim());
            }}
          >
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search product or customer"
              aria-label="Search reviews"
            />
            <select value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Filter reviews by rating">
              <option value="">All ratings</option>
              {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} star</option>)}
            </select>
            <Button variant="ghost" size="sm" type="submit">Search</Button>
          </form>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {state.reviews.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.star}</div>
              No reviews found
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead>
                  <tr><th>ID</th><th>Product</th><th>Customer</th><th>Rating</th><th>Review</th><th>Brand reply</th><th>Date</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {state.reviews.map((review) => (
                    <tr key={review.id}>
                      <td>{review.id}</td>
                      <td>{review.productName}</td>
                      <td>{review.customerName}</td>
                      <td>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</td>
                      <td style={{ maxWidth: 280 }}>
                        {review.title && <strong style={{ display: 'block' }}>{review.title}</strong>}
                        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {review.body || '—'}
                        </span>
                      </td>
                      <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {review.brandReply || '—'}
                      </td>
                      <td>{formatDateTime(review.createdAt)}</td>
                      <td>
                        <Button variant="ghost" size="sm" onClick={() => setConfirming(review)}>Remove</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Remove Review"
          message={`Remove review #${confirming.id} by ${confirming.customerName} on ${confirming.productName}? It will be hidden from the product page.`}
          confirmLabel="Remove Review"
          loading={busy}
          onConfirm={handleRemove}
          onClose={() => setConfirming(null)}
        />
      )}
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── COMMUNITY MODERATION TAB ──────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function CommunityDetailDialog({ designId, onClose, onRemoved }) {
  const [state, setState] = useState({ loading: true, detail: null, error: null });
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminCommunityDesign(designId, { signal: controller.signal })
      .then((raw) => {
        if (controller.signal.aborted) return;
        setState({
          loading: false,
          error: null,
          detail: {
            design: mapFeedItem(raw.design),
            likers: raw.likers ?? [],
            comments: raw.comments ?? [],
          },
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ loading: false, detail: null, error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [designId]);

  const handleRemoveComment = async () => {
    if (!confirming || !state.detail) return;
    setBusy(true);
    try {
      await deleteDesignComment(designId, confirming.id);
      setState((prev) => ({
        ...prev,
        detail: {
          ...prev.detail,
          comments: prev.detail.comments.filter((c) => c.id !== confirming.id),
        },
      }));
      setConfirming(null);
    } catch {
      // keep dialog open; error surfaces on next fetch
    } finally {
      setBusy(false);
    }
  };

  const detail = state.detail;

  return (
    <>
      <Dialog title="Community design" eyebrow="Moderation" onClose={onClose}>
        {state.loading ? (
          <p>Loading design…</p>
        ) : state.error ? (
          <ErrorBlock message={state.error} />
        ) : (
          <div className="cm-admin-community-detail">
            {detail.design.thumbnailUrl ? (
              <img
                className="cm-admin-community-detail__preview"
                src={detail.design.thumbnailUrl}
                alt={`Preview of ${detail.design.name}`}
              />
            ) : null}
            <h3 className="cm-admin-community-detail__name">{detail.design.name}</h3>
            {detail.design.description && (
              <p className="cm-admin-community-detail__desc">{detail.design.description}</p>
            )}
            <div className="cm-admin-community-detail__facts">
              <span><strong>Owner</strong>{detail.design.username || 'Customer'}</span>
              <span><strong>Product</strong>{detail.design.productName || '—'}</span>
              <span><strong>Published</strong>{formatDateTime(detail.design.createdAt)}</span>
              <span><strong>Likes</strong>{formatCount(detail.design.likeCount)}</span>
              <span><strong>Comments</strong>{formatCount(detail.design.commentCount)}</span>
              <span><strong>Recreations</strong>{formatCount(detail.design.remixCount)}</span>
            </div>

            <section className="cm-admin-community-detail__section">
              <h4>Liked by ({formatCount(detail.likers.length)})</h4>
              {detail.likers.length === 0 ? (
                <p className="cm-admin-community-detail__muted">No likes yet.</p>
              ) : (
                <ul className="cm-admin-community-detail__likers">
                  {detail.likers.map((liker) => (
                    <li key={`${liker.userId}-${liker.likedAt}`}>
                      <span className="cm-admin-community-detail__avatar" aria-hidden="true">
                        {(liker.displayName || '?').slice(0, 1).toUpperCase()}
                      </span>
                      <span>{liker.displayName || 'Customer'}</span>
                      <em>{formatDateTime(liker.likedAt)}</em>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="cm-admin-community-detail__section">
              <h4>Comments ({formatCount(detail.comments.length)})</h4>
              {detail.comments.length === 0 ? (
                <p className="cm-admin-community-detail__muted">No comments yet.</p>
              ) : (
                <ul className="cm-admin-community-detail__comments">
                  {detail.comments.map((comment) => (
                    <li key={comment.id}>
                      <div>
                        <strong>{comment.userDisplayName || 'Customer'}</strong>
                        <span>{formatDateTime(comment.createdAt)}</span>
                        <p>{comment.content}</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setConfirming(comment)}>
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="cm-admin-community-detail__footer">
              <Button variant="outline" size="sm" onClick={() => onRemoved(detail.design)}>
                Remove from community
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {confirming && (
        <ConfirmDialog
          title="Remove Comment"
          message={`Remove this comment by ${confirming.userDisplayName || 'this customer'}?`}
          confirmLabel="Remove Comment"
          loading={busy}
          onConfirm={handleRemoveComment}
          onClose={() => setConfirming(null)}
        />
      )}
    </>
  );
}

function CommunityTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(0);
  const [feed, setFeed] = useState({ key: null, data: null, error: null });
  const [detailId, setDetailId] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchCommunityFeedPage({ sort, page, size: 25, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setFeed({ key: `${reloadKey}:${sort}:${page}`, data, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setFeed({ key: `${reloadKey}:${sort}:${page}`, data: null, error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey, sort, page]);

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setBusy(true);
    try {
      await archiveAdminCommunityDesign(archiveTarget.id);
      toast('success', `"${archiveTarget.name}" removed from the community`);
      setArchiveTarget(null);
      setDetailId(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const loading = feed.key !== `${reloadKey}:${sort}:${page}`;
  if (loading) return <MetricSkeleton count={4} />;
  if (feed.error) return <ErrorBlock message={feed.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const designs = feed.data?.content ?? [];
  const totalPages = feed.data?.totalPages ?? 0;
  const totals = designs.reduce(
    (acc, design) => ({
      likes: acc.likes + (design.likeCount ?? 0),
      comments: acc.comments + (design.commentCount ?? 0),
      remixes: acc.remixes + (design.remixCount ?? 0),
    }),
    { likes: 0, comments: 0, remixes: 0 },
  );

  return (
    <>
      <div className="cm-metrics">
        <MetricCard label="Published Designs" value={formatCount(feed.data?.totalElements ?? 0)} />
        <MetricCard label="Likes (page)" value={formatCount(totals.likes)} />
        <MetricCard label="Comments (page)" value={formatCount(totals.comments)} />
        <MetricCard label="Recreations (page)" value={formatCount(totals.remixes)} />
      </div>

      <div className="cm-admin-panel">
        <div className="cm-admin-panel__header">
          <h3 className="cm-admin-panel__title">Community Designs</h3>
          <div className="cm-admin-filter">
            <select
              className="cm-admin-filter__select"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(0);
              }}
              aria-label="Sort community designs"
            >
              <option value="recent">Newest first</option>
              <option value="popular">Most liked</option>
            </select>
          </div>
        </div>
        <div className="cm-admin-panel__body cm-admin-panel__body--flush">
          {designs.length === 0 ? (
            <div className="cm-admin-panel__empty">
              <div className="cm-admin-panel__empty-icon">{TAB_ICONS.comment}</div>
              No published designs in the community feed
            </div>
          ) : (
            <div className="cm-admin-table-wrap">
              <table className="cm-admin-table">
                <thead>
                  <tr><th>Design</th><th>Owner</th><th>Product</th><th>Likes</th><th>Comments</th><th>Recreations</th><th>Published</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {designs.map((design) => (
                    <tr key={design.id}>
                      <td><strong>{design.name}</strong></td>
                      <td>{design.username || '—'}</td>
                      <td>{design.productName || '—'}</td>
                      <td>{formatCount(design.likeCount ?? 0)}</td>
                      <td>{formatCount(design.commentCount ?? 0)}</td>
                      <td>{formatCount(design.remixCount ?? 0)}</td>
                      <td>{formatDateTime(design.createdAt)}</td>
                      <td>
                        <div className="cm-admin-row-actions">
                          <Button variant="ghost" size="sm" onClick={() => setDetailId(design.id)}>
                            Inspect
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setArchiveTarget(design)}>
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {totalPages > 1 && (
          <div className="cm-admin-pager">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(p - 1, 0))}>
              Previous
            </Button>
            <span>Page {page + 1} of {totalPages}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {detailId && (
        <CommunityDetailDialog
          designId={detailId}
          onClose={() => setDetailId(null)}
          onRemoved={(design) => setArchiveTarget(design)}
        />
      )}

      {archiveTarget && (
        <ConfirmDialog
          title="Remove from community"
          message={`Remove "${archiveTarget.name}" by ${archiveTarget.username || 'this customer'} from the community feed? The owner will be notified.`}
          confirmLabel="Remove design"
          loading={busy}
          onConfirm={handleArchive}
          onClose={() => setArchiveTarget(null)}
        />
      )}
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── ADMIN NOTIFICATIONS TAB ───────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function AdminNotificationsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, items: [], unread: 0, error: null });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchNotifications({ size: 50, signal: controller.signal }),
      fetchUnreadCount({ signal: controller.signal }),
    ])
      .then(([page, unread]) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, items: page.content, unread, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, items: [], unread: 0, error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setState((prev) => ({
        ...prev,
        items: prev.items.map((n) => (n.id === id ? { ...n, read: true } : n)),
        unread: Math.max(0, prev.unread - 1),
      }));
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    }
  };

  const handleMarkAll = async () => {
    setBusy(true);
    try {
      await markAllNotificationsRead();
      toast('success', 'All notifications marked as read');
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (state.key !== reloadKey) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <div className="cm-admin-panel">
      <div className="cm-admin-panel__header">
        <h3 className="cm-admin-panel__title">Admin Notifications ({state.unread} unread)</h3>
        <Button variant="ghost" size="sm" onClick={handleMarkAll} disabled={busy || state.unread === 0}>
          Mark all as read
        </Button>
      </div>
      <div className="cm-admin-panel__body cm-admin-panel__body--flush">
        {state.items.length === 0 ? (
          <div className="cm-admin-panel__empty">
            <div className="cm-admin-panel__empty-icon">{TAB_ICONS.bell}</div>
            No notifications yet
          </div>
        ) : (
          <ul className="cm-admin-notifications">
            {state.items.map((item) => (
              <li key={item.id} className={`cm-admin-notifications__item${item.read ? '' : ' is-unread'}`}>
                <span className="cm-admin-notifications__icon" aria-hidden="true">{TAB_ICONS.bell}</span>
                <div className="cm-admin-notifications__body">
                  <div className="cm-admin-notifications__head">
                    <strong className="cm-admin-notifications__title">{item.title}</strong>
                    {!item.read && <span className="cm-admin-notifications__badge">New</span>}
                  </div>
                  <p className="cm-admin-notifications__message">{item.message}</p>
                  <span className="cm-admin-notifications__time">{formatDateTime(item.createdAt)}</span>
                </div>
                {!item.read && (
                  <Button variant="ghost" size="sm" onClick={() => handleMarkRead(item.id)}>Mark read</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── SETTINGS TAB ──────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function SettingsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, settings: [], error: null });
  const [drafts, setDrafts] = useState({});
  const [savingKey, setSavingKey] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchPlatformSettings({ signal: controller.signal })
      .then((settings) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, settings, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, settings: [], error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey]);

  const save = async (setting) => {
    const value = drafts[setting.key] ?? setting.value;
    setSavingKey(setting.key);
    try {
      await updatePlatformSetting(setting.key, value, setting.description);
      toast('success', `${setting.key} updated`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast('error', getApiErrorMessage(err));
    } finally {
      setSavingKey(null);
    }
  };

  if (state.key !== reloadKey) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <div className="cm-admin-panel">
      <div className="cm-admin-panel__header">
        <h3 className="cm-admin-panel__title">Platform Settings</h3>
      </div>
      <div className="cm-admin-panel__body">
        <p style={{ marginTop: 0, color: 'var(--cm-ink-soft)' }}>
          Commission is configurable here and is used to calculate brand net payouts. No commission value is hardcoded in the application.
        </p>
        {state.settings.length === 0 ? (
          <div className="cm-admin-panel__empty">No settings configured</div>
        ) : (
          <div className="cm-admin-table-wrap">
            <table className="cm-admin-table">
              <thead><tr><th>Key</th><th>Description</th><th>Value</th><th>Actions</th></tr></thead>
              <tbody>
                {state.settings.map((setting) => (
                  <tr key={setting.id}>
                    <td><code>{setting.key}</code></td>
                    <td>{setting.description || '—'}</td>
                    <td>
                      <input
                        value={drafts[setting.key] ?? setting.value}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [setting.key]: e.target.value }))}
                        aria-label={`Value for ${setting.key}`}
                        style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--cm-line-strong)', background: 'var(--cm-surface)', color: 'var(--cm-ink)', width: '100%' }}
                      />
                    </td>
                    <td>
                      <Button variant="primary" size="sm" onClick={() => save(setting)} disabled={savingKey === setting.key}>
                        {savingKey === setting.key ? 'Saving…' : 'Save'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── AUDIT LOGS TAB ────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function AuditLogsTab() {
  const [reloadKey, setReloadKey] = useState(0);
  const [pageNum, setPageNum] = useState(0);
  const [state, setState] = useState({ key: null, page: null, error: null });

  useEffect(() => {
    const requestKey = `${reloadKey}:${pageNum}`;
    const controller = new AbortController();
    fetchAuditLogs({ page: pageNum, size: 20, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, page, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, page: null, error: getApiErrorMessage(err) });
      });
    return () => controller.abort();
  }, [reloadKey, pageNum]);

  if (state.key !== `${reloadKey}:${pageNum}`) return <MetricSkeleton count={3} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const page = state.page || { content: [], number: 0, totalPages: 0, totalElements: 0 };

  return (
    <div className="cm-admin-panel">
      <div className="cm-admin-panel__header">
        <h3 className="cm-admin-panel__title">Audit Logs ({formatCount(page.totalElements)})</h3>
      </div>
      <div className="cm-admin-panel__body cm-admin-panel__body--flush">
        {page.content.length === 0 ? (
          <div className="cm-admin-panel__empty">
            <div className="cm-admin-panel__empty-icon">{TAB_ICONS.history}</div>
            No audit entries yet
          </div>
        ) : (
          <div className="cm-admin-table-wrap">
            <table className="cm-admin-table">
              <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
              <tbody>
                {page.content.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDateTime(entry.createdAt)}</td>
                    <td>{entry.actorEmail || 'System'}</td>
                    <td><StatusBadge status={entry.action} /></td>
                    <td>{entry.entityType}{entry.entityId ? ` #${entry.entityId}` : ''}</td>
                    <td style={{ maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.details || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {page.totalPages > 1 && (
        <div className="cm-admin-pagination">
          <span className="cm-admin-pagination__info">Page {page.number + 1} of {page.totalPages}</span>
          <button type="button" className="cm-admin-pagination__btn" disabled={page.number <= 0} onClick={() => setPageNum((n) => Math.max(0, n - 1))}>← Previous</button>
          <button type="button" className="cm-admin-pagination__btn" disabled={page.number >= page.totalPages - 1} onClick={() => setPageNum((n) => n + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// ── MAIN ADMIN DASHBOARD PAGE ─────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

function AdminDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(() =>
    TABS.some((tab) => tab.id === initialTab) ? initialTab : 'overview',
  );
  const [toastData, setToastData] = useState(null);
  const [categories, setCategories] = useState([]);

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId }, { replace: true });
  };

  const showToast = useCallback((type, message) => {
    setToastData({ type, message, key: Date.now() });
  }, []);

  const dismissToast = useCallback(() => setToastData(null), []);

  const loadCategories = useCallback(async () => {
    try {
      const data = await fetchAllCategories();
      setCategories(data);
    } catch {
      // Categories load failure is non-critical; forms will just have an empty dropdown
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAllCategories()
      .then((data) => {
        if (!cancelled) setCategories(data);
      })
      .catch(() => {
        // Categories load failure is non-critical; forms will just have an empty dropdown
      });
    return () => {
      cancelled = true;
    };
  }, []);

  let content;
  switch (activeTab) {
    case 'overview':
      content = <OverviewTab />;
      break;
    case 'products':
      content = <ProductsTab categories={categories} toast={showToast} />;
      break;
    case 'categories':
      content = <CategoriesTab categories={categories} onReload={loadCategories} toast={showToast} />;
      break;
    case 'orders':
      content = <OrdersTab toast={showToast} />;
      break;
    case 'users':
      content = <UsersTab />;
      break;
    case 'analytics':
      content = <AnalyticsTab />;
      break;
    case 'brand-applications':
      content = <BrandApplicationsTab toast={showToast} />;
      break;
    case 'brands':
      content = <BrandsTab toast={showToast} />;
      break;
    case 'product-approvals':
      content = <ProductApprovalsTab toast={showToast} />;
      break;
    case 'payments':
      content = <PaymentsTab />;
      break;
    case 'reports':
      content = <ReportsTab toast={showToast} />;
      break;
    case 'reviews':
      content = <ReviewsTab toast={showToast} />;
      break;
    case 'community':
      content = <CommunityTab toast={showToast} />;
      break;
    case 'notifications':
      content = <AdminNotificationsTab toast={showToast} />;
      break;
    case 'settings':
      content = <SettingsTab toast={showToast} />;
      break;
    case 'audit-logs':
      content = <AuditLogsTab />;
      break;
    default:
      content = <OverviewTab />;
  }

  return (
    <DashboardShell
      variant="admin"
      eyebrow="Administration"
      title="Admin Console"
      tabs={TABS}
      activeTab={activeTab}
      onSelectTab={selectTab}
    >
      {toastData && (
        <Toast key={toastData.key} type={toastData.type} message={toastData.message} onDismiss={dismissToast} />
      )}

      <div role="tabpanel">{content}</div>
    </DashboardShell>
  );
}

export default AdminDashboardPage;
