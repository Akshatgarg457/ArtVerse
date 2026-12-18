import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import ProductImage from '../../components/marketplace/ProductImage';
import { ProductSilhouette } from '../../components/design/ProductSilhouettes';
import { studioCategoryForDesign, studioTypeForDesign, productMatchesStudioType } from '../../utils/studioProductMatch';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { clearCart, fetchCart, removeCartItem, updateCartItem } from '../../services/cart';
import { fetchMarketplaceProduct } from '../../services/catalog';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCount, formatPrice } from '../../utils/format';
import './CartPage.css';

const SKELETON_ROWS = [0, 1, 2];

function CartSkeleton() {
  return (
    <div className="cm-cart__skeleton" role="status" aria-live="polite">
      <span className="cm-sr-only">Loading your cart…</span>
      {SKELETON_ROWS.map((row) => (
        <div className="cm-cart__skeleton-row" key={row} aria-hidden="true">
          <span className="cm-skeleton cm-cart__skeleton-media" />
          <div className="cm-cart__skeleton-body">
            <span className="cm-skeleton cm-cart__skeleton-line" />
            <span className="cm-skeleton cm-cart__skeleton-line cm-cart__skeleton-line--short" />
          </div>
          <span className="cm-skeleton cm-cart__skeleton-qty" />
          <span className="cm-skeleton cm-cart__skeleton-total" />
        </div>
      ))}
    </div>
  );
}

function CartState({ tone = 'default', title, message, children }) {
  const isError = tone === 'error';

  return (
    <div className="cm-cart__state" role={isError ? 'alert' : undefined}>
      <span
        className={`cm-cart__state-icon ${isError ? 'is-error' : ''}`.trim()}
        aria-hidden="true"
      >
        {isError ? (
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 4 2.8 20h18.4L12 4Z" strokeLinejoin="round" />
            <path d="M12 9.5v4.5" strokeLinecap="round" />
            <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="9" cy="20" r="1.4" />
            <circle cx="17" cy="20" r="1.4" />
            <path d="M3 4h2.2l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L21 8H6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9.5 8h5" strokeLinecap="round" />
          </svg>
        )}
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {children}
    </div>
  );
}

function CartItemRow({ item, imageUrl, imagesReady, locked, pending, onQuantityChange, onRemove }) {
  const category = studioCategoryForDesign({ selectedSleeveType: item.designStyle, productName: item.productName });
  const savedType = studioTypeForDesign({ selectedSleeveType: item.designStyle, productName: item.productName });
  const type = category?.types.find(option => item.designProductId &&
    productMatchesStudioType({ name: item.productName }, option.id)) || savedType;
  const wrongProduct = Boolean(item.designId && (item.designProductId != null
    ? String(item.designProductId) !== String(item.productId)
    : savedType && !productMatchesStudioType({ name: item.productName }, savedType.id)));
  const [draft, setDraft] = useState(String(item.quantity));
  const [error, setError] = useState('');
  const syncedQuantity = useRef(item.quantity);

  useEffect(() => {
    if (item.quantity !== syncedQuantity.current) {
      syncedQuantity.current = item.quantity;
      setDraft(String(item.quantity));
      setError('');
    }
  }, [item.quantity]);

  const commitQuantity = async (nextQuantity) => {
    if (locked) return;

    if (!Number.isInteger(nextQuantity) || nextQuantity < 1) {
      setError('Quantity must be a whole number of at least 1.');
      setDraft(String(item.quantity));
      return;
    }
    if (nextQuantity === item.quantity) {
      setError('');
      setDraft(String(item.quantity));
      return;
    }

    setError('');
    try {
      await onQuantityChange(item, nextQuantity);
    } catch (updateError) {
      if (updateError.message) {
        setError(updateError.message);
        setDraft(String(item.quantity));
      }
    }
  };

  const handleDraftChange = (event) => {
    setDraft(event.target.value);
    setError('');
  };

  const handleDraftCommit = () => {
    if (locked) return;
    const trimmed = draft.trim();
    if (trimmed === '') {
      setDraft(String(item.quantity));
      setError('');
      return;
    }
    commitQuantity(Number(trimmed));
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleDraftCommit();
    }
  };

  return (
    <li className={`cm-cart__row ${pending ? 'is-pending' : ''}`.trim()}>
      <div className="cm-cart__row-media">
        {item.designId && category && type ? (
          <div className="cm-cart__design-mockup" role="img" aria-label={`${item.designName} on ${type.name}`}>
            <ProductSilhouette categoryId={category.id} typeId={type.silhouette || type.id}
              color={item.designColor || '#ffffff'} placement={item.designPreviewSide || 'front'} />
            {item.designPreviewUrl && <img src={item.designPreviewUrl} alt="" />}
          </div>
        ) : imagesReady ? (
          <ProductImage src={imageUrl} alt={item.productName || 'Product'} />
        ) : (
          <span className="cm-skeleton cm-cart__row-media-skeleton" aria-hidden="true" />
        )}
      </div>

      <div className="cm-cart__row-info">
        <Link className="cm-cart__row-name" to={`/marketplace/${item.productId}`}>
          {item.productName || 'Product'}
        </Link>
        <span className="cm-cart__row-unit">{formatPrice(item.price)} each</span>
        {item.variantLabel && <span className="cm-cart__row-unit">{item.variantLabel}</span>}
        {item.designId != null && <span className="cm-cart__row-design">Design: {item.designName || 'Custom design'}</span>}
        {wrongProduct && <span className="cm-cart__row-error">This saved {type.name} is linked to a different product. Remove it and choose a matching style before checkout.</span>}
      </div>

      <div className="cm-cart__row-qty">
        <span className="cm-cart__row-label" id={`cart-qty-label-${item.id}`}>
          Quantity
        </span>
        <div
          className="cm-cart__qty"
          role="group"
          aria-labelledby={`cart-qty-label-${item.id}`}
        >
          <button
            type="button"
            onClick={() => commitQuantity(item.quantity - 1)}
            disabled={locked || item.quantity <= 1}
            aria-label={`Decrease quantity of ${item.productName || 'item'}`}
          >
            −
          </button>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={draft}
            onChange={handleDraftChange}
            onBlur={handleDraftCommit}
            onKeyDown={handleKeyDown}
            disabled={locked}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `cart-qty-error-${item.id}` : undefined}
            aria-label={`Quantity of ${item.productName || 'item'}`}
          />
          <button
            type="button"
            onClick={() => commitQuantity(item.quantity + 1)}
            disabled={locked}
            aria-label={`Increase quantity of ${item.productName || 'item'}`}
          >
            +
          </button>
        </div>
        {error && (
          <p className="cm-cart__row-error" id={`cart-qty-error-${item.id}`} role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="cm-cart__row-total">
        <span className="cm-cart__row-label">Line total</span>
        <strong>{formatPrice(item.subtotal)}</strong>
      </div>

      <div className="cm-cart__row-actions">
        <button
          type="button"
          className="cm-cart__remove"
          onClick={() => onRemove(item)}
          disabled={locked}
        >
          Remove
        </button>
      </div>
    </li>
  );
}

function CartPage() {
  const { logout } = useAuth();
  const { setCart: setSharedCart } = useCart();

  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, cart: null, error: '' });
  const [images, setImages] = useState({ key: null, map: {} });
  const [notice, setNotice] = useState(null);
  const [pendingItemId, setPendingItemId] = useState(null);
  const [clearing, setClearing] = useState(false);
  const pendingRef = useRef(false);
  const clearingRef = useRef(false);

  const requestKey = reloadKey;
  const isLoading = state.key !== requestKey;
  const items = useMemo(
    () => (Array.isArray(state.cart?.items) ? state.cart.items : []),
    [state.cart],
  );
  const locked = pendingItemId !== null;
  const hasMismatchedDesign = items.some(item => {
    if (!item.designId) return false;
    if (item.designProductId != null) return String(item.designProductId) !== String(item.productId);
    const type = studioTypeForDesign({ selectedSleeveType: item.designStyle, productName: item.productName });
    return type && !productMatchesStudioType({ name: item.productName }, type.id);
  });
  const productIds = useMemo(
    () => [
      ...new Set(
        items
          .map((item) => item?.productId)
          .filter((id) => id !== null && id !== undefined),
      ),
    ],
    [items],
  );
  const imagesReady = productIds.length === 0 || images.key === requestKey;
  const totalQuantity = items.reduce((sum, item) => {
    const quantity = Number(item?.quantity);
    return sum + (Number.isInteger(quantity) && quantity > 0 ? quantity : 0);
  }, 0);

  useEffect(() => {
    const controller = new AbortController();

    fetchCart({ signal: controller.signal })
      .then((cart) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, cart, error: '' });
        setSharedCart(cart);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          logout();
          return;
        }
        setState({ key: requestKey, cart: null, error: getApiErrorMessage(error) });
      });

    return () => controller.abort();
  }, [requestKey, logout, setSharedCart]);

  useEffect(() => {
    if (productIds.length === 0) return undefined;

    const controller = new AbortController();

    Promise.allSettled(
      productIds.map((id) => fetchMarketplaceProduct(id, { signal: controller.signal })),
    ).then((results) => {
      if (controller.signal.aborted) return;
      const map = {};
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          map[productIds[index]] = result.value?.imageUrl || null;
        }
      });
      setImages({ key: requestKey, map });
    });

    return () => controller.abort();
  }, [productIds, requestKey]);

  const refreshAfterMutation = async () => {
    const fresh = await fetchCart();
    setState((current) => ({ ...current, cart: fresh, error: '' }));
    setSharedCart(fresh);
    return fresh;
  };

  const changeQuantity = async (item, quantity) => {
    if (pendingRef.current) return;

    pendingRef.current = true;
    setPendingItemId(item.id);
    setNotice(null);

    try {
      await updateCartItem(item.id, quantity);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      if (error.response?.status === 404) {
        try {
          await refreshAfterMutation();
          setNotice({ tone: 'success', message: 'This item was already removed from your cart.' });
        } catch (refreshError) {
          setState({ key: requestKey, cart: null, error: getApiErrorMessage(refreshError) });
        }
        return;
      }
      throw new Error(getApiErrorMessage(error), { cause: error });
    }

    try {
      await refreshAfterMutation();
    } catch (refreshError) {
      if (refreshError.response?.status === 401) {
        logout();
        return;
      }
      setState({ key: requestKey, cart: null, error: getApiErrorMessage(refreshError) });
    } finally {
      pendingRef.current = false;
      setPendingItemId(null);
    }
  };

  const handleRemove = async (item) => {
    if (pendingRef.current) return;

    pendingRef.current = true;
    setPendingItemId(item.id);
    setNotice(null);

    try {
      await removeCartItem(item.id);
      await refreshAfterMutation();
      setNotice({
        tone: 'success',
        message: `${item.productName || 'Item'} was removed from your cart.`,
      });
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      if (error.response?.status === 404) {
        try {
          await refreshAfterMutation();
        } catch {
          setState({ key: requestKey, cart: null, error: getApiErrorMessage(error) });
        }
        setNotice({ tone: 'success', message: 'This item was already removed from your cart.' });
        return;
      }
      setNotice({ tone: 'error', message: getApiErrorMessage(error) });
    } finally {
      pendingRef.current = false;
      setPendingItemId(null);
    }
  };

  const handleClear = async () => {
    if (clearingRef.current) return;
    if (!window.confirm('Remove all items from your cart? This cannot be undone.')) return;

    clearingRef.current = true;
    setClearing(true);
    setNotice(null);

    try {
      await clearCart();
      await refreshAfterMutation();
      setNotice({ tone: 'success', message: 'All items were removed from your cart.' });
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      setNotice({ tone: 'error', message: getApiErrorMessage(error) });
    } finally {
      clearingRef.current = false;
      setClearing(false);
    }
  };

  return (
    <section className="cm-cart">
      <div className="cm-container">
        <header className="cm-cart__header">
          <div>
            <span className="cm-eyebrow">Your selections</span>
            <h1 className="cm-cart__title">Your Cart</h1>
            <p className="cm-cart__subtitle">
              Review products, quantities and totals, then continue to checkout.
            </p>
          </div>
          {items.length > 0 && (
            <Button
              variant="outline"
              onClick={handleClear}
              disabled={clearing || locked}
            >
              {clearing ? 'Clearing…' : 'Clear cart'}
            </Button>
          )}
        </header>

        {notice && (
          <p
            className={`cm-cart__notice is-${notice.tone}`}
            role={notice.tone === 'error' ? 'alert' : 'status'}
          >
            {notice.message}
          </p>
        )}

        {hasMismatchedDesign && <p className="cm-cart__notice is-error" role="alert">
          A saved design is attached to a different product style. Remove that item before checkout.
        </p>}

        {isLoading ? (
          <CartSkeleton />
        ) : state.error ? (
          <CartState tone="error" title="We couldn't load your cart" message={state.error}>
            <div className="cm-cart__state-actions">
              <Button variant="primary" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
              <Button to="/marketplace" variant="outline">
                Browse products
              </Button>
            </div>
          </CartState>
        ) : items.length === 0 ? (
          <CartState
            title="Your cart is empty"
            message="You haven't added any products yet. Browse the marketplace to find something you like."
          >
            <div className="cm-cart__state-actions">
              <Button to="/marketplace" variant="primary">
                Browse products
              </Button>
            </div>
          </CartState>
        ) : (
          <>
            <ul className="cm-cart__list" aria-label="Cart items">
              {items.map((item) => (
                <CartItemRow
                  key={item.id}
                  item={item}
                  imageUrl={images.map[item.productId]}
                  imagesReady={imagesReady}
                  locked={locked || clearing}
                  pending={pendingItemId === item.id}
                  onQuantityChange={changeQuantity}
                  onRemove={handleRemove}
                />
              ))}
            </ul>

            <footer className="cm-cart__summary">
              <div className="cm-cart__summary-total">
                <span>
                  Total · {formatCount(totalQuantity)} {totalQuantity === 1 ? 'item' : 'items'}
                </span>
                <strong>{formatPrice(state.cart?.totalPrice)}</strong>
              </div>
              {!(locked || clearing || hasMismatchedDesign) && (
                <div className="cm-cart__summary-actions">
                  <Button to="/checkout">Proceed to checkout</Button>
                </div>
              )}
              <p>Prices, quantities and totals are provided by the store.</p>
            </footer>
          </>
        )}
      </div>
    </section>
  );
}

export default CartPage;
