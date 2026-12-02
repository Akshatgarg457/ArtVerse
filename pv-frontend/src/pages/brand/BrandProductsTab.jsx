import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import { fetchActiveCategories } from '../../services/catalog';
import {
  addBrandVariant,
  createBrandProduct,
  fetchBrandProduct,
  fetchBrandProductHistory,
  fetchBrandProducts,
  publishBrandProduct,
  submitBrandProduct,
  unpublishBrandProduct,
  updateBrandProduct,
  updateBrandVariantStock,
} from '../../services/brand';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { formatDateTime, formatPrice } from '../../utils/format';
import { BrandDialog, EmptyState, ErrorBlock, MetricSkeleton, PanelSkeleton, StatusBadge } from './brandUi';
import { BRAND_PRODUCT_STATUSES, COLORS, FITS, SIZES, SLEEVES } from './brandConstants';

const PRODUCT_FIELDS = ['name', 'sku', 'basePrice', 'description', 'categoryId', 'thumbnailUrl'];

function emptyProductForm() {
  return {
    name: '',
    sku: '',
    description: '',
    categoryId: '',
    basePrice: '',
    thumbnailUrl: '',
    customizable: true,
    supportedFits: [],
    supportedColors: [],
    supportedSleeveTypes: [],
  };
}

function toProductPayload(form) {
  return {
    name: form.name.trim(),
    sku: form.sku.trim(),
    description: form.description.trim() || null,
    categoryId: form.categoryId ? Number(form.categoryId) : null,
    basePrice: Number(form.basePrice),
    currency: 'INR',
    thumbnailUrl: form.thumbnailUrl.trim() || null,
    customizable: Boolean(form.customizable),
    supportedFits: form.supportedFits,
    supportedColors: form.supportedColors,
    supportedSleeveTypes: form.supportedSleeveTypes,
  };
}

function toggleValue(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function ImagePreview({ url }) {
  const trimmed = url?.trim();
  const [failedUrl, setFailedUrl] = useState(null);
  if (!trimmed || failedUrl === trimmed) return null;
  return (
    <div className="cm-brand-field__preview">
      <img src={trimmed} alt="Thumbnail preview" onError={() => setFailedUrl(trimmed)} />
    </div>
  );
}

function MultiChoice({ label, options, selected, onChange }) {
  return (
    <div className="cm-brand-field">
      <span className="cm-brand-field__label">{label}</span>
      <div className="cm-brand-choice">
        {options.map((option) => (
          <label key={option} className={`cm-brand-choice__item${selected.includes(option) ? ' is-selected' : ''}`}>
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={() => onChange(toggleValue(selected, option))}
            />
            {option}
          </label>
        ))}
      </div>
    </div>
  );
}

function ProductFields({ form, setForm, errors, categories, editing }) {
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <div className="cm-brand-form">
      <div className="cm-brand-form__row">
        <div className="cm-brand-field">
          <label htmlFor="product-name">Product name *</label>
          <input id="product-name" value={form.name} maxLength={255} onChange={(e) => update('name', e.target.value)} />
          {errors.name && <span className="cm-brand-field__error">{errors.name}</span>}
        </div>
        <div className="cm-brand-field">
          <label htmlFor="product-sku">SKU *</label>
          <input
            id="product-sku"
            value={form.sku}
            maxLength={100}
            disabled={editing}
            onChange={(e) => update('sku', e.target.value)}
          />
          {errors.sku && <span className="cm-brand-field__error">{errors.sku}</span>}
        </div>
      </div>

      <div className="cm-brand-form__row">
        <div className="cm-brand-field">
          <label htmlFor="product-category">Category</label>
          <select id="product-category" value={form.categoryId} onChange={(e) => update('categoryId', e.target.value)}>
            <option value="">Uncategorised</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          {errors.categoryId && <span className="cm-brand-field__error">{errors.categoryId}</span>}
        </div>
        <div className="cm-brand-field">
          <label htmlFor="product-price">Base price (₹) *</label>
          <input
            id="product-price"
            type="number"
            min="0.01"
            step="0.01"
            value={form.basePrice}
            onChange={(e) => update('basePrice', e.target.value)}
          />
          {errors.basePrice && <span className="cm-brand-field__error">{errors.basePrice}</span>}
        </div>
      </div>

      <div className="cm-brand-field">
        <label htmlFor="product-image">Thumbnail URL</label>
        <input id="product-image" value={form.thumbnailUrl} maxLength={500} onChange={(e) => update('thumbnailUrl', e.target.value)} placeholder="https://" />
        <ImagePreview url={form.thumbnailUrl} />
        {errors.thumbnailUrl && <span className="cm-brand-field__error">{errors.thumbnailUrl}</span>}
      </div>

      <div className="cm-brand-field">
        <label htmlFor="product-description">Description</label>
        <textarea
          id="product-description"
          rows={4}
          maxLength={5000}
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
        {errors.description && <span className="cm-brand-field__error">{errors.description}</span>}
      </div>

      <MultiChoice label="Supported fits" options={FITS} selected={form.supportedFits} onChange={(next) => update('supportedFits', next)} />
      <MultiChoice label="Supported colours" options={COLORS} selected={form.supportedColors} onChange={(next) => update('supportedColors', next)} />
      <MultiChoice label="Supported sleeves" options={SLEEVES} selected={form.supportedSleeveTypes} onChange={(next) => update('supportedSleeveTypes', next)} />

      <label className="cm-brand-check">
        <input type="checkbox" checked={form.customizable} onChange={(e) => update('customizable', e.target.checked)} />
        <span>Allow customers to customise this product in the Design Studio</span>
      </label>
    </div>
  );
}

function ProductFormDialog({ initial, categories, saving, error, fieldErrors, onSave, onClose }) {
  const [form, setForm] = useState(initial);

  return (
    <BrandDialog title={initial.sku ? `Edit ${initial.name}` : 'Edit product'} eyebrow="Product" onClose={onClose}>
      {error && <div className="cm-brand-alert" role="alert">{error}</div>}
      <ProductFields form={form} setForm={setForm} errors={fieldErrors} categories={categories} editing />
      <div className="cm-brand-confirm__actions">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="primary" size="sm" onClick={() => onSave(form)} disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </BrandDialog>
  );
}

function productToForm(product) {
  return {
    name: product.name ?? '',
    sku: product.sku ?? '',
    description: product.description ?? '',
    categoryId: product.categoryId ?? '',
    basePrice: product.basePrice ?? '',
    thumbnailUrl: product.thumbnailUrl ?? '',
    customizable: Boolean(product.customizable),
    supportedFits: product.supportedFits ?? [],
    supportedColors: product.supportedColors ?? [],
    supportedSleeveTypes: product.supportedSleeveTypes ?? [],
  };
}

// ── My Products ───────────────────────────────────────────────────────

export function MyProductsTab({ toast, onAddProduct, reloadSignal = 0 }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [state, setState] = useState({ key: null, products: [], error: '' });
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [history, setHistory] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const requestKey = `${reloadKey}:${reloadSignal}:${statusFilter}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandProducts({ status: statusFilter || undefined, size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, products: page.content, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, products: [], error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey, statusFilter]);

  useEffect(() => {
    fetchActiveCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const reload = () => setReloadKey((key) => key + 1);

  const runAction = async (product, action, successMessage) => {
    setBusyId(product.id);
    try {
      await action(product.id);
      toast('success', successMessage);
      reload();
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const openHistory = async (product) => {
    try {
      const entries = await fetchBrandProductHistory(product.id);
      setHistory({ product, entries });
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    }
  };

  const handleSave = async (form) => {
    if (!editing) return;
    setSaving(true);
    setFormError('');
    setFieldErrors({});
    try {
      await updateBrandProduct(editing.id, toProductPayload(form));
      toast('success', 'Product updated');
      setEditing(null);
      reload();
    } catch (error) {
      const errors = getApiFieldErrors(error, PRODUCT_FIELDS);
      setFieldErrors(errors);
      if (Object.keys(errors).length === 0) setFormError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (state.key !== requestKey) return <MetricSkeleton count={4} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={reload} />;

  return (
    <>
      <div className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">My Products ({state.products.length})</h2>
          <div className="cm-brand-panel__actions">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter products by status">
              <option value="">All statuses</option>
              {BRAND_PRODUCT_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            <Button variant="primary" size="sm" onClick={onAddProduct}>+ Add Product</Button>
          </div>
        </div>

        {state.products.length === 0 ? (
          <EmptyState
            title="No products yet"
            text="Create your first product draft, add a variant with stock, then submit it for admin approval."
            action={<Button variant="primary" size="sm" onClick={onAddProduct}>Add your first product</Button>}
          />
        ) : (
          <div className="cm-brand-table-wrap">
            <table className="cm-brand-table">
              <thead>
                <tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Status</th><th>Updated</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {state.products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="cm-brand-table__product">{product.name}</div>
                      {product.rejectionReason && product.status === 'REJECTED' && (
                        <div className="cm-brand-table__note">Rejected: {product.rejectionReason}</div>
                      )}
                    </td>
                    <td>{product.sku}</td>
                    <td>{product.categoryName || '—'}</td>
                    <td>₹{formatPrice(product.basePrice)}</td>
                    <td><StatusBadge status={product.status} /></td>
                    <td>{formatDateTime(product.updatedAt || product.createdAt)}</td>
                    <td>
                      <div className="cm-brand-table__actions">
                        <Button variant="ghost" size="sm" onClick={() => openHistory(product)}>History</Button>
                        {product.status !== 'SUSPENDED' && product.status !== 'PENDING_APPROVAL' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setEditing(product); setFormError(''); setFieldErrors({}); }}
                          >
                            Edit
                          </Button>
                        )}
                        {(product.status === 'DRAFT' || product.status === 'REJECTED' || product.status === 'UNPUBLISHED') && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={busyId === product.id}
                            onClick={() => runAction(product, submitBrandProduct, 'Product submitted for approval')}
                          >
                            Submit
                          </Button>
                        )}
                        {product.status === 'APPROVED' && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={busyId === product.id}
                            onClick={() => runAction(product, publishBrandProduct, 'Product published to the marketplace')}
                          >
                            Publish
                          </Button>
                        )}
                        {product.status === 'PUBLISHED' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === product.id}
                            onClick={() => runAction(product, unpublishBrandProduct, 'Product removed from the marketplace')}
                          >
                            Unpublish
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <ProductFormDialog
          initial={productToForm(editing)}
          categories={categories}
          saving={saving}
          error={formError}
          fieldErrors={fieldErrors}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}

      {history && (
        <BrandDialog title={`${history.product.name} — Approval History`} onClose={() => setHistory(null)}>
          {history.entries.length === 0 ? (
            <div className="cm-brand-empty__text">No approval events recorded yet.</div>
          ) : (
            <ul className="cm-brand-history">
              {history.entries.map((entry) => (
                <li key={entry.id} className="cm-brand-history__item">
                  <div className="cm-brand-history__meta">{formatDateTime(entry.createdAt)}</div>
                  <div>{entry.fromStatus || '—'} → <strong>{entry.toStatus}</strong> <span className="cm-brand-history__action">{entry.action}</span></div>
                  {entry.reason && <div className="cm-brand-history__reason">{entry.reason}</div>}
                </li>
              ))}
            </ul>
          )}
        </BrandDialog>
      )}
    </>
  );
}

// ── Add Product ───────────────────────────────────────────────────────

const EMPTY_VARIANT = {
  sku: '',
  size: 'M',
  color: 'Black',
  fit: 'Regular',
  sleeveType: 'Half Sleeve',
  priceOverride: '',
  stockQuantity: '',
  imageUrl: '',
};

export function AddProductTab({ toast, onGoToProducts, brandStatus }) {
  const locked = brandStatus !== 'APPROVED';
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyProductForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);
  const [existingProducts, setExistingProducts] = useState([]);
  const [baseProductId, setBaseProductId] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [variantForm, setVariantForm] = useState(EMPTY_VARIANT);
  const [variantError, setVariantError] = useState('');
  const [variantSaving, setVariantSaving] = useState(false);
  const [stockDrafts, setStockDrafts] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchActiveCategories().then(setCategories).catch(() => setCategories([]));
    fetchBrandProducts({ size: 100 })
      .then((page) => {
        const editable = page.content.filter((p) =>
          ['DRAFT', 'REJECTED', 'UNPUBLISHED'].includes(p.status));
        setExistingProducts(editable);
      })
      .catch(() => setExistingProducts([]));
  }, []);

  const refreshVariants = async (productId) => {
    try {
      const product = await fetchBrandProduct(productId);
      setVariants(product.variants ?? []);
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    }
  };

  const handleBaseChange = (event) => {
    const id = event.target.value;
    setBaseProductId(id);
    setErrors({});
    setFormError('');
    const product = existingProducts.find((p) => String(p.id) === id);
    if (product) {
      setEditingProduct(product);
      setForm(productToForm(product));
    } else {
      setEditingProduct(null);
      setForm(emptyProductForm());
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Product name is required';
    if (!form.sku.trim()) nextErrors.sku = 'SKU is required';
    if (!form.basePrice || Number(form.basePrice) <= 0) nextErrors.basePrice = 'Enter a price greater than 0';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      if (editingProduct) {
        const updated = await updateBrandProduct(editingProduct.id, toProductPayload(form));
        setEditingProduct(updated);
        setExistingProducts((current) => current.map((p) => (p.id === updated.id ? updated : p)));
        toast('success', `Updated "${updated.name}".`);
      } else {
        const product = await createBrandProduct(toProductPayload(form));
        setCreated(product);
        setVariants([]);
        toast('success', 'Draft created. Add at least one variant to submit it for approval.');
      }
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error, PRODUCT_FIELDS);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleAddVariant = async (event) => {
    event.preventDefault();
    if (!variantForm.sku.trim()) {
      setVariantError('Variant SKU is required');
      return;
    }
    if (variantForm.stockQuantity === '' || Number(variantForm.stockQuantity) < 0) {
      setVariantError('Stock quantity must be zero or more');
      return;
    }
    setVariantError('');
    setVariantSaving(true);
    try {
      await addBrandVariant(created.id, {
        sku: variantForm.sku.trim(),
        size: variantForm.size || null,
        color: variantForm.color || null,
        fit: variantForm.fit || null,
        sleeveType: variantForm.sleeveType || null,
        priceOverride: variantForm.priceOverride ? Number(variantForm.priceOverride) : null,
        stockQuantity: Number(variantForm.stockQuantity),
        imageUrl: variantForm.imageUrl.trim() || null,
      });
      toast('success', 'Variant added');
      setVariantForm(EMPTY_VARIANT);
      await refreshVariants(created.id);
    } catch (error) {
      setVariantError(getApiErrorMessage(error));
    } finally {
      setVariantSaving(false);
    }
  };

  const handleStockUpdate = async (variant) => {
    const next = stockDrafts[variant.id];
    if (next === undefined || next === '' || Number(next) < 0) return;
    try {
      await updateBrandVariantStock(created.id, variant.id, Number(next));
      toast('success', `Stock updated for ${variant.sku}`);
      setStockDrafts((current) => ({ ...current, [variant.id]: undefined }));
      await refreshVariants(created.id);
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await submitBrandProduct(created.id);
      toast('success', 'Product submitted for admin approval');
      onGoToProducts();
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <div className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">{created.name} — Variants</h2>
          <div className="cm-brand-panel__actions">
            <Button variant="ghost" size="sm" onClick={onGoToProducts}>Back to products</Button>
            <Button variant="primary" size="sm" onClick={handleSubmit} disabled={submitting || variants.length === 0}>
              {submitting ? 'Submitting…' : 'Submit for approval'}
            </Button>
          </div>
        </div>

        <p className="cm-brand-panel__hint">
          A product needs at least one variant before it can be submitted. Stock is reduced automatically
          when customers place orders, so overselling is prevented at the database level.
        </p>

        {variants.length === 0 ? (
          <EmptyState title="No variants yet" text="Add the first size/colour combination below." />
        ) : (
          <div className="cm-brand-table-wrap">
            <table className="cm-brand-table">
              <thead>
                <tr><th>SKU</th><th>Size</th><th>Colour</th><th>Fit</th><th>Sleeve</th><th>Price</th><th>Stock</th><th>Update stock</th></tr>
              </thead>
              <tbody>
                {variants.map((variant) => (
                  <tr key={variant.id}>
                    <td>{variant.sku}</td>
                    <td>{variant.size || '—'}</td>
                    <td>{variant.color || '—'}</td>
                    <td>{variant.fit || '—'}</td>
                    <td>{variant.sleeveType || '—'}</td>
                    <td>₹{formatPrice(variant.effectivePrice ?? variant.priceOverride ?? created.basePrice)}</td>
                    <td>{variant.stockQuantity}</td>
                    <td>
                      <div className="cm-brand-table__actions">
                        <input
                          type="number"
                          min="0"
                          style={{ width: 90 }}
                          value={stockDrafts[variant.id] ?? ''}
                          placeholder={String(variant.stockQuantity)}
                          onChange={(e) => setStockDrafts((current) => ({ ...current, [variant.id]: e.target.value }))}
                          aria-label={`New stock for ${variant.sku}`}
                        />
                        <Button variant="ghost" size="sm" onClick={() => handleStockUpdate(variant)}>Save</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form className="cm-brand-form cm-brand-form--inline" onSubmit={handleAddVariant}>
          <h3 className="cm-brand-form__heading">Add variant</h3>
          {variantError && <div className="cm-brand-alert" role="alert">{variantError}</div>}
          <div className="cm-brand-form__row">
            <div className="cm-brand-field">
              <label htmlFor="variant-sku">Variant SKU *</label>
              <input id="variant-sku" value={variantForm.sku} maxLength={100} onChange={(e) => setVariantForm((f) => ({ ...f, sku: e.target.value }))} />
            </div>
            <div className="cm-brand-field">
              <label htmlFor="variant-stock">Stock quantity *</label>
              <input id="variant-stock" type="number" min="0" value={variantForm.stockQuantity} onChange={(e) => setVariantForm((f) => ({ ...f, stockQuantity: e.target.value }))} />
            </div>
          </div>
          <div className="cm-brand-form__row">
            <div className="cm-brand-field">
              <label htmlFor="variant-size">Size</label>
              <select id="variant-size" value={variantForm.size} onChange={(e) => setVariantForm((f) => ({ ...f, size: e.target.value }))}>
                {SIZES.map((size) => <option key={size}>{size}</option>)}
              </select>
            </div>
            <div className="cm-brand-field">
              <label htmlFor="variant-color">Colour</label>
              <select id="variant-color" value={variantForm.color} onChange={(e) => setVariantForm((f) => ({ ...f, color: e.target.value }))}>
                {COLORS.map((color) => <option key={color}>{color}</option>)}
              </select>
            </div>
          </div>
          <div className="cm-brand-form__row">
            <div className="cm-brand-field">
              <label htmlFor="variant-fit">Fit</label>
              <select id="variant-fit" value={variantForm.fit} onChange={(e) => setVariantForm((f) => ({ ...f, fit: e.target.value }))}>
                {FITS.map((fit) => <option key={fit}>{fit}</option>)}
              </select>
            </div>
            <div className="cm-brand-field">
              <label htmlFor="variant-sleeve">Sleeve</label>
              <select id="variant-sleeve" value={variantForm.sleeveType} onChange={(e) => setVariantForm((f) => ({ ...f, sleeveType: e.target.value }))}>
                {SLEEVES.map((sleeve) => <option key={sleeve}>{sleeve}</option>)}
              </select>
            </div>
          </div>
          <div className="cm-brand-form__row">
            <div className="cm-brand-field">
              <label htmlFor="variant-price">Price override (₹)</label>
              <input id="variant-price" type="number" min="0.01" step="0.01" value={variantForm.priceOverride} onChange={(e) => setVariantForm((f) => ({ ...f, priceOverride: e.target.value }))} />
            </div>
            <div className="cm-brand-field">
              <label htmlFor="variant-image">Image URL</label>
              <input id="variant-image" value={variantForm.imageUrl} maxLength={500} onChange={(e) => setVariantForm((f) => ({ ...f, imageUrl: e.target.value }))} />
            </div>
          </div>
          <div className="cm-brand-form__actions">
            <Button type="submit" variant="primary" size="sm" disabled={variantSaving}>
              {variantSaving ? 'Adding…' : 'Add variant'}
            </Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="cm-brand-panel">
      <div className="cm-brand-panel__header">
        <h2 className="cm-brand-panel__title">Add Product</h2>
      </div>
      <p className="cm-brand-panel__hint">
        New products start as a draft. After you add variants, submit the product for admin approval.
        Only approved products can be published to the marketplace.
      </p>
      {locked && (
        <div className="cm-brand-alert" role="status">
          Product management unlocks once a platform admin approves your brand. Current status: {brandStatus}.
        </div>
      )}
      {existingProducts.length > 0 && (
        <div className="cm-brand-field cm-brand-field--start">
          <label htmlFor="base-product">Start from a saved product</label>
          <select id="base-product" value={baseProductId} onChange={handleBaseChange}>
            <option value="">Create a new product</option>
            {existingProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.status === 'DRAFT' ? 'Draft' : p.status === 'REJECTED' ? 'Rejected' : 'Unpublished'}
              </option>
            ))}
          </select>
          {editingProduct && (
            <span className="cm-brand-field__hint">
              Updating “{editingProduct.name}” — you can change the image, description and other details, then save.
            </span>
          )}
        </div>
      )}
      {formError && <div className="cm-brand-alert" role="alert">{formError}</div>}
      <form onSubmit={handleCreate}>
        <ProductFields form={form} setForm={setForm} errors={errors} categories={categories} editing={Boolean(editingProduct)} />
        <div className="cm-brand-form__actions">
          <Button type="submit" variant="primary" size="md" disabled={saving || locked}>
            {saving ? 'Saving…' : editingProduct ? 'Save changes' : 'Create draft'}
          </Button>
        </div>
      </form>
    </div>
  );
}

// ── Product Approvals ─────────────────────────────────────────────────

export function ProductApprovalsTab({ toast, reloadSignal = 0 }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, products: [], error: '' });
  const [history, setHistory] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const requestKey = `${reloadKey}:${reloadSignal}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandProducts({ size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        const relevant = page.content.filter((product) =>
          product.status === 'PENDING_APPROVAL'
          || product.status === 'APPROVED'
          || product.status === 'REJECTED'
          || product.status === 'SUSPENDED');
        setState({ key: requestKey, products: relevant, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, products: [], error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const runAction = async (product, action, message) => {
    setBusyId(product.id);
    try {
      await action(product.id);
      toast('success', message);
      reload();
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const openHistory = async (product) => {
    try {
      const entries = await fetchBrandProductHistory(product.id);
      setHistory({ product, entries });
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    }
  };

  if (state.key !== requestKey) return <PanelSkeleton rows={4} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={reload} />;

  return (
    <>
      <div className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">Product Approvals</h2>
          <Button variant="ghost" size="sm" onClick={reload}>Refresh</Button>
        </div>
        <p className="cm-brand-panel__hint">
          Admin approval is required before publishing. While a product is pending you cannot edit it.
        </p>
        {state.products.length === 0 ? (
          <EmptyState title="Nothing in review" text="Submit a draft product to see its approval status here." />
        ) : (
          <div className="cm-brand-table-wrap">
            <table className="cm-brand-table">
              <thead>
                <tr><th>Product</th><th>SKU</th><th>Status</th><th>Submitted</th><th>Decision</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {state.products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.name}</td>
                    <td>{product.sku}</td>
                    <td><StatusBadge status={product.status} /></td>
                    <td>{formatDateTime(product.submittedAt)}</td>
                    <td className="cm-brand-table__note">{product.rejectionReason || '—'}</td>
                    <td>
                      <div className="cm-brand-table__actions">
                        <Button variant="ghost" size="sm" onClick={() => openHistory(product)}>History</Button>
                        {product.status === 'APPROVED' && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={busyId === product.id}
                            onClick={() => runAction(product, publishBrandProduct, 'Product published')}
                          >
                            Publish
                          </Button>
                        )}
                        {product.status === 'REJECTED' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === product.id}
                            onClick={() => runAction(product, submitBrandProduct, 'Product resubmitted for approval')}
                          >
                            Resubmit
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {history && (
        <BrandDialog title={`${history.product.name} — Approval History`} onClose={() => setHistory(null)}>
          <ul className="cm-brand-history">
            {history.entries.map((entry) => (
              <li key={entry.id} className="cm-brand-history__item">
                <div className="cm-brand-history__meta">{formatDateTime(entry.createdAt)}</div>
                <div>{entry.fromStatus || '—'} → <strong>{entry.toStatus}</strong></div>
                {entry.reason && <div className="cm-brand-history__reason">{entry.reason}</div>}
              </li>
            ))}
          </ul>
          {history.entries.length === 0 && <div className="cm-brand-empty__text">No history yet.</div>}
        </BrandDialog>
      )}
    </>
  );
}
