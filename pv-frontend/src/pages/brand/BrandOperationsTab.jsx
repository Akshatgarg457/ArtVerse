import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import {
  fetchBrandInventory,
  fetchBrandOrders,
  updateBrandFulfilment,
  updateBrandVariantStock,
} from '../../services/brand';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCount, formatDateTime, formatPrice } from '../../utils/format';
import { BrandDialog, EmptyState, ErrorBlock, PanelSkeleton, StatusBadge } from './brandUi';
import { ORDER_STATUSES } from './brandConstants';

const NEXT_FULFILMENT = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
};

function FulfilmentDialog({ order, item, saving, onSave, onClose }) {
  const options = NEXT_FULFILMENT[item.fulfilmentStatus] ?? [];
  const [status, setStatus] = useState(options[0] ?? '');
  const [trackingNumber, setTrackingNumber] = useState(item.trackingNumber ?? '');
  const [carrier, setCarrier] = useState(item.carrier ?? '');

  return (
    <BrandDialog title={`Update ${item.productName}`} eyebrow={`Order #${order.orderNumber}`} onClose={onClose}>
      <p className="cm-brand-confirm__body">
        Current fulfilment status: <StatusBadge status={item.fulfilmentStatus} />
      </p>
      <div className="cm-brand-form">
        <div className="cm-brand-field">
          <label htmlFor="next-status">Next status *</label>
          <select id="next-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {options.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        {status === 'SHIPPED' && (
          <>
            <div className="cm-brand-field">
              <label htmlFor="tracking-number">Tracking number</label>
              <input id="tracking-number" value={trackingNumber} maxLength={100} onChange={(e) => setTrackingNumber(e.target.value)} />
            </div>
            <div className="cm-brand-field">
              <label htmlFor="carrier">Carrier</label>
              <input id="carrier" value={carrier} maxLength={100} onChange={(e) => setCarrier(e.target.value)} />
            </div>
          </>
        )}
      </div>
      <div className="cm-brand-confirm__actions">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button
          variant="primary"
          size="sm"
          disabled={saving || !status}
          onClick={() => onSave({ status, trackingNumber: trackingNumber.trim() || null, carrier: carrier.trim() || null })}
        >
          {saving ? 'Updating…' : 'Update fulfilment'}
        </Button>
      </div>
    </BrandDialog>
  );
}

export function BrandOrdersTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('');
  const [state, setState] = useState({ key: null, orders: [], error: '' });
  const [fulfilment, setFulfilment] = useState(null);
  const [saving, setSaving] = useState(false);

  const requestKey = `${reloadKey}:${status}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandOrders({ status: status || undefined, size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, orders: page.content, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, orders: [], error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey, status]);

  const handleSave = async (payload) => {
    if (!fulfilment) return;
    setSaving(true);
    try {
      await updateBrandFulfilment(fulfilment.order.id, fulfilment.item.id, payload);
      toast('success', `${fulfilment.item.productName} marked ${payload.status.toLowerCase()}`);
      setFulfilment(null);
      setReloadKey((key) => key + 1);
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (state.key !== requestKey) return <PanelSkeleton rows={5} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <>
      <div className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">Orders ({state.orders.length})</h2>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter orders by status">
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <p className="cm-brand-panel__hint">
          You only see items belonging to your brand. Payments and refunds are handled by the platform.
        </p>

        {state.orders.length === 0 ? (
          <EmptyState title="No orders yet" text="Orders containing your products will appear here." />
        ) : (
          <div className="cm-brand-orders">
            {state.orders.map((order) => (
              <article key={order.id} className="cm-brand-order">
                <header className="cm-brand-order__head">
                  <div>
                    <div className="cm-brand-order__number">#{order.orderNumber}</div>
                    <div className="cm-brand-order__meta">
                      {formatDateTime(order.createdAt)} · {order.customerName || order.shippingName}
                    </div>
                  </div>
                  <div className="cm-brand-order__badges">
                    <StatusBadge status={order.orderStatus} />
                    <span className="cm-brand-order__amount">₹{formatPrice(order.brandSubtotal)}</span>
                  </div>
                </header>

                <div className="cm-brand-order__address">
                  {order.shippingName}, {order.shippingAddressLine1}
                  {order.shippingAddressLine2 ? `, ${order.shippingAddressLine2}` : ''}
                  {order.shippingCity ? `, ${order.shippingCity}` : ''}
                  {order.shippingState ? `, ${order.shippingState}` : ''}
                  {order.shippingPincode ? ` - ${order.shippingPincode}` : ''}
                  {order.shippingPhone ? ` · ${order.shippingPhone}` : ''}
                </div>

                <div className="cm-brand-table-wrap">
                  <table className="cm-brand-table">
                    <thead>
                      <tr><th>Item</th><th>SKU</th><th>Qty</th><th>Unit price</th><th>Fulfilment</th><th>Tracking</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.id}>
                          <td>{item.productName}{item.size || item.color ? ` (${[item.size, item.color].filter(Boolean).join(' / ')})` : ''}</td>
                          <td>{item.sku}</td>
                          <td>{item.quantity}</td>
                          <td>₹{formatPrice(item.unitPrice)}</td>
                          <td><StatusBadge status={item.fulfilmentStatus} /></td>
                          <td>{item.trackingNumber ? `${item.trackingNumber}${item.carrier ? ` · ${item.carrier}` : ''}` : '—'}</td>
                          <td>
                            {NEXT_FULFILMENT[item.fulfilmentStatus] ? (
                              <Button variant="ghost" size="sm" onClick={() => setFulfilment({ order, item })}>Update</Button>
                            ) : (
                              <span className="cm-brand-table__note">Final</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {fulfilment && (
        <FulfilmentDialog
          order={fulfilment.order}
          item={fulfilment.item}
          saving={saving}
          onSave={handleSave}
          onClose={() => setFulfilment(null)}
        />
      )}
    </>
  );
}

export function BrandInventoryTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [lowOnly, setLowOnly] = useState(false);
  const [state, setState] = useState({ key: null, items: [], error: '' });
  const [drafts, setDrafts] = useState({});

  const requestKey = `${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandInventory({ signal: controller.signal })
      .then((items) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, items, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, items: [], error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey]);

  if (state.key !== requestKey) return <PanelSkeleton rows={5} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const visible = lowOnly ? state.items.filter((item) => item.lowStock || !item.available) : state.items;
  const lowCount = state.items.filter((item) => item.lowStock).length;
  const outCount = state.items.filter((item) => !item.available).length;
  const totalSold = state.items.reduce((sum, item) => sum + Number(item.soldQuantity || 0), 0);

  const updateStock = async (item) => {
    const next = drafts[item.variantId];
    if (next === undefined || next === '' || Number(next) < 0) return;
    try {
      await updateBrandVariantStock(item.productId, item.variantId, Number(next));
      toast('success', `Stock updated for ${item.sku}`);
      setDrafts((current) => ({ ...current, [item.variantId]: undefined }));
      setReloadKey((key) => key + 1);
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    }
  };

  return (
    <div className="cm-brand-panel">
      <div className="cm-brand-panel__header">
        <h2 className="cm-brand-panel__title">Inventory</h2>
        <label className="cm-brand-check">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
          <span>Low / out of stock only</span>
        </label>
      </div>

      <div className="cm-brand-inventory-summary">
        <span>{state.items.length} variants</span>
        <span>{formatCount(totalSold)} units sold</span>
        <span className={lowCount > 0 ? 'is-warning' : ''}>{lowCount} low stock</span>
        <span className={outCount > 0 ? 'is-danger' : ''}>{outCount} out of stock</span>
      </div>

      {visible.length === 0 ? (
        <EmptyState title="Nothing to show" text={lowOnly ? 'No variants are low on stock.' : 'Add variants to products to track inventory.'} />
      ) : (
        <div className="cm-brand-table-wrap">
          <table className="cm-brand-table">
            <thead>
              <tr><th>Product</th><th>SKU</th><th>Variant</th><th>Product status</th><th>Stock</th><th>Sold</th><th>Availability</th><th>Update stock</th></tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.variantId}>
                  <td>{item.productName}</td>
                  <td>{item.sku}</td>
                  <td>{[item.size, item.color, item.fit].filter(Boolean).join(' / ') || '—'}</td>
                  <td><StatusBadge status={item.productStatus} /></td>
                  <td>
                    {item.stockQuantity}
                    {item.lowStock && <span className="cm-brand-table__flag">low</span>}
                  </td>
                  <td>{formatCount(item.soldQuantity)}</td>
                  <td>{item.available ? 'Available' : 'Out of stock'}</td>
                  <td>
                    <div className="cm-brand-table__actions">
                      <input
                        type="number"
                        min="0"
                        style={{ width: 90 }}
                        value={drafts[item.variantId] ?? ''}
                        placeholder={String(item.stockQuantity)}
                        onChange={(e) => setDrafts((current) => ({ ...current, [item.variantId]: e.target.value }))}
                        aria-label={`New stock for ${item.sku}`}
                      />
                      <Button variant="ghost" size="sm" onClick={() => updateStock(item)}>Save</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
