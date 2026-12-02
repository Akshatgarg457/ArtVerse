import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { fetchBrandOverview, fetchBrandProfile } from '../../services/brand';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notifications';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCount, formatDateTime, formatPrice } from '../../utils/format';
import { AddProductTab, MyProductsTab, ProductApprovalsTab } from './BrandProductsTab';
import { BrandInventoryTab, BrandOrdersTab } from './BrandOperationsTab';
import { BrandAnalyticsTab, BrandReviewsTab } from './BrandInsightsTab';
import { BrandCommunityTab } from './BrandCommunityTab';
import { BrandProfileTab, BrandSettingsTab } from './BrandAccountTab';
import DashboardShell from '../../components/dashboard/DashboardShell';
import {
  EmptyState,
  ErrorBlock,
  MetricCard,
  MetricSkeleton,
  PanelSkeleton,
  StatusBadge,
  Toast,
} from './brandUi';
import './BrandDashboardPage.css';

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'grid', group: 'Overview' },
  { id: 'products', label: 'My Products', icon: 'package', group: 'Catalog' },
  { id: 'add-product', label: 'Add Product', icon: 'plus', group: 'Catalog' },
  { id: 'approvals', label: 'Product Approvals', icon: 'check', group: 'Catalog' },
  { id: 'orders', label: 'Orders', icon: 'truck', group: 'Operations' },
  { id: 'inventory', label: 'Inventory', icon: 'box', group: 'Operations' },
  { id: 'community', label: 'Community', icon: 'comment', group: 'Audience' },
  { id: 'reviews', label: 'Reviews', icon: 'star', group: 'Audience' },
  { id: 'analytics', label: 'Sales Analytics', icon: 'chart', group: 'Insights' },
  { id: 'profile', label: 'Brand Profile', icon: 'user', group: 'Account' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'Account' },
  { id: 'notifications', label: 'Notifications', icon: 'bell', group: 'Account' },
];

function OverviewTab({ profile, onNavigate }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: '' });

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandOverview({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, data, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: reloadKey, data: null, error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, [reloadKey]);

  if (state.key !== reloadKey) return <MetricSkeleton count={6} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const data = state.data;
  const recentOrders = data.recentOrders ?? [];

  return (
    <>
      {profile.status !== 'APPROVED' && (
        <div className={`cm-brand-alert cm-brand-alert--${profile.status === 'REJECTED' ? 'danger' : 'info'}`}>
          {profile.status === 'REJECTED'
            ? `Your application was rejected: ${profile.rejectionReason || 'check your profile for details'}. Correct your details and resubmit.`
            : 'Your brand application is pending admin review. Product management unlocks once an admin approves your brand.'}
          <Button variant="ghost" size="sm" onClick={() => onNavigate('profile')}>Open profile</Button>
        </div>
      )}

      <div className="cm-brand-metrics">
        <MetricCard label="Total Products" value={formatCount(data.totalProducts)} sub={`${formatCount(data.publishedProducts)} published`} />
        <MetricCard label="Pending Approvals" value={formatCount(data.pendingApprovals)} />
        <MetricCard label="Orders" value={formatCount(data.totalOrders)} sub={`${formatCount(data.pendingOrders)} in fulfilment`} />
        <MetricCard label="Total Sales" value={`₹${formatPrice(data.totalSales)}`} sub={`This month ₹${formatPrice(data.monthlyRevenue)}`} />
        <MetricCard label="Reviews" value={formatCount(data.totalReviews)} sub={data.averageRating ? `${Number(data.averageRating).toFixed(1)} avg rating` : 'No ratings yet'} />
        <MetricCard label="Low Stock" value={formatCount(data.lowStockVariants)} sub="variants at threshold" />
      </div>

      <div className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">Recent Orders</h2>
          <Button variant="ghost" size="sm" onClick={() => onNavigate('orders')}>View all orders</Button>
        </div>
        {recentOrders.length === 0 ? (
          <EmptyState title="No orders yet" text="Orders containing your products will appear here." />
        ) : (
          <div className="cm-brand-table-wrap">
            <table className="cm-brand-table">
              <thead>
                <tr><th>Order</th><th>Customer</th><th>Items</th><th>Brand subtotal</th><th>Status</th><th>Placed</th></tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>#{order.orderNumber}</td>
                    <td>{order.customerName || order.shippingName}</td>
                    <td>{order.items?.length ?? 0}</td>
                    <td>₹{formatPrice(order.brandSubtotal)}</td>
                    <td><StatusBadge status={order.orderStatus} /></td>
                    <td>{formatDateTime(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function BrandNotificationsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [pageNum, setPageNum] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [state, setState] = useState({ key: null, page: null, error: '' });

  const requestKey = `${reloadKey}:${pageNum}:${unreadOnly}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchNotifications({ unreadOnly, page: pageNum, size: 20, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, page, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, page: null, error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey, pageNum, unreadOnly]);

  const markOne = async (notification) => {
    try {
      await markNotificationRead(notification.id);
      setReloadKey((key) => key + 1);
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    }
  };

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      toast('success', 'All notifications marked as read');
      setReloadKey((key) => key + 1);
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    }
  };

  if (state.key !== requestKey) return <PanelSkeleton rows={5} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const page = state.page || { content: [], number: 0, totalPages: 0, totalElements: 0 };

  return (
    <div className="cm-brand-panel">
      <div className="cm-brand-panel__header">
        <h2 className="cm-brand-panel__title">Notifications</h2>
        <div className="cm-brand-panel__actions">
          <label className="cm-brand-check">
            <input type="checkbox" checked={unreadOnly} onChange={(e) => { setUnreadOnly(e.target.checked); setPageNum(0); }} />
            <span>Unread only</span>
          </label>
          <Button variant="ghost" size="sm" onClick={markAll} disabled={page.content.every((item) => item.read)}>Mark all read</Button>
        </div>
      </div>

      {page.content.length === 0 ? (
        <EmptyState title="No notifications" text={unreadOnly ? 'You have no unread notifications.' : 'Brand updates will appear here.'} />
      ) : (
        <ul className="cm-brand-notifications">
          {page.content.map((notification) => (
            <li key={notification.id} className={`cm-brand-notification${notification.read ? '' : ' is-unread'}`}>
              <div className="cm-brand-notification__body">
                <div className="cm-brand-notification__title">{notification.title}</div>
                <div className="cm-brand-notification__message">{notification.message}</div>
                <div className="cm-brand-notification__meta">
                  {formatDateTime(notification.createdAt)} · {notification.type}
                </div>
              </div>
              {!notification.read && (
                <Button variant="ghost" size="sm" onClick={() => markOne(notification)}>Mark read</Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {page.totalPages > 1 && (
        <div className="cm-brand-pagination">
          <span>Page {page.number + 1} of {page.totalPages}</span>
          <Button variant="ghost" size="sm" disabled={page.number <= 0} onClick={() => setPageNum((n) => Math.max(0, n - 1))}>← Previous</Button>
          <Button variant="ghost" size="sm" disabled={page.number >= page.totalPages - 1} onClick={() => setPageNum((n) => n + 1)}>Next →</Button>
        </div>
      )}
    </div>
  );
}

function BrandDashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = TABS.some((tab) => tab.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [toastData, setToastData] = useState(null);
  const [profileState, setProfileState] = useState({ loading: true, profile: null, error: '' });

  const showToast = useCallback((type, message) => {
    setToastData({ type, message, key: Date.now() });
  }, []);

  const dismissToast = useCallback(() => setToastData(null), []);

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandProfile({ signal: controller.signal })
      .then((profile) => {
        if (controller.signal.aborted) return;
        setProfileState({ loading: false, profile, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setProfileState({ loading: false, profile: null, error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, []);

  const navigateTo = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const profile = profileState.profile;

  let content;
  if (profileState.loading) {
    content = <MetricSkeleton count={6} />;
  } else if (profileState.error) {
    content = <ErrorBlock message={profileState.error} />;
  } else {
    switch (activeTab) {
      case 'products':
        content = <MyProductsTab toast={showToast} onAddProduct={() => navigateTo('add-product')} />;
        break;
      case 'add-product':
        content = <AddProductTab toast={showToast} onGoToProducts={() => navigateTo('products')} brandStatus={profile.status} />;
        break;
      case 'approvals':
        content = <ProductApprovalsTab toast={showToast} />;
        break;
      case 'orders':
        content = <BrandOrdersTab toast={showToast} />;
        break;
      case 'inventory':
        content = <BrandInventoryTab toast={showToast} />;
        break;
      case 'community':
        content = <BrandCommunityTab toast={showToast} />;
        break;
      case 'reviews':
        content = <BrandReviewsTab toast={showToast} />;
        break;
      case 'analytics':
        content = <BrandAnalyticsTab />;
        break;
      case 'profile':
        content = (
          <BrandProfileTab
            profile={profile}
            toast={showToast}
            onUpdated={(updated) => setProfileState({ loading: false, profile: updated, error: '' })}
          />
        );
        break;
      case 'settings':
        content = <BrandSettingsTab profile={profile} toast={showToast} />;
        break;
      case 'notifications':
        content = <BrandNotificationsTab toast={showToast} />;
        break;
      case 'overview':
      default:
        content = <OverviewTab profile={profile} onNavigate={navigateTo} />;
    }
  }

  const activeLabel = TABS.find((tab) => tab.id === activeTab)?.label || 'Overview';

  return (
    <DashboardShell
      variant="brand"
      eyebrow="Brand Studio"
      title={profile?.brandName || user?.name || 'Your Brand'}
      subtitle={`${activeLabel} · products, fulfilment, audience and sales`}
      tabs={TABS}
      activeTab={activeTab}
      onSelectTab={navigateTo}
      statusBadge={
        profile ? (
          <span className="cm-dash__brand-status">
            <StatusBadge status={profile.status} />
            <span className={`cm-dash__brand-account cm-dash__brand-account--${profile.accountStatus}`}>
              {profile.accountStatus}
            </span>
          </span>
        ) : null
      }
    >
      {toastData && (
        <Toast key={toastData.key} type={toastData.type} message={toastData.message} onDismiss={dismissToast} />
      )}

      <div className="cm-brand__content">{content}</div>
    </DashboardShell>
  );
}

export default BrandDashboardPage;
