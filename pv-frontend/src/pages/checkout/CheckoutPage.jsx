import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/orders/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { fetchCart } from '../../services/cart';
import { checkoutCart, fetchOrders, initiatePayment } from '../../services/orders';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCount, formatPrice } from '../../utils/format';
import './CheckoutPage.css';

function SummaryLines({ lines }) {
  return (
    <ul className="cm-checkout__lines">
      {lines.map((line) => (
        <li key={line.key}>
          <span>
            {line.name} × {formatCount(line.quantity)}
          </span>
          <strong>{formatPrice(line.subtotal)}</strong>
        </li>
      ))}
    </ul>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="cm-checkout__skeleton" role="status" aria-live="polite">
      <span className="cm-sr-only">Loading checkout…</span>
      <div className="cm-checkout__skeleton-panel" aria-hidden="true">
        <span className="cm-skeleton cm-checkout__skeleton-line" />
        <span className="cm-skeleton cm-checkout__skeleton-area" />
        <span className="cm-skeleton cm-checkout__skeleton-line cm-checkout__skeleton-line--short" />
      </div>
      <div className="cm-checkout__skeleton-panel" aria-hidden="true">
        <span className="cm-skeleton cm-checkout__skeleton-line" />
        <span className="cm-skeleton cm-checkout__skeleton-line" />
        <span className="cm-skeleton cm-checkout__skeleton-line cm-checkout__skeleton-line--short" />
      </div>
    </div>
  );
}

function CheckoutState({ tone = 'default', title, message, children }) {
  const isError = tone === 'error';

  return (
    <div className="cm-checkout__state" role={isError ? 'alert' : undefined}>
      <span
        className={`cm-checkout__state-icon ${isError ? 'is-error' : ''}`.trim()}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
          {isError ? (
            <>
              <path d="M12 4 2.8 20h18.4L12 4Z" strokeLinejoin="round" />
              <path d="M12 9.5v4.5" strokeLinecap="round" />
              <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
            </>
          ) : (
            <>
              <circle cx="9" cy="20" r="1.4" />
              <circle cx="17" cy="20" r="1.4" />
              <path d="M3 4h2.2l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L21 8H6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M9.5 8h5" strokeLinecap="round" />
            </>
          )}
        </svg>
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {children}
    </div>
  );
}

function CheckoutPage() {
  const { logout } = useAuth();
  const { setCart: setSharedCart } = useCart();

  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, cart: null, error: '' });
  const [address, setAddress] = useState({
    shippingName: '',
    shippingAddressLine1: '',
    shippingAddressLine2: '',
    shippingCity: '',
    shippingState: '',
    shippingPincode: '',
    shippingCountry: 'India',
    shippingPhone: '',
  });
  const [addressError, setAddressError] = useState('');
  const [formError, setFormError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentResult, setPaymentResult] = useState(null);
  const placingRef = useRef(false);
  const payingRef = useRef(false);

  const requestKey = reloadKey;
  const isLoading = state.key !== requestKey;
  const items = useMemo(
    () => (Array.isArray(state.cart?.items) ? state.cart.items : []),
    [state.cart],
  );
  const paymentSettled = paymentResult?.status === 'PAID';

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

  // After an interrupted checkout request the order may exist even though the
  // client never saw the response. The backend offers GET /api/orders as a safe
  // recovery path, so look for a just-created PENDING order before allowing a
  // retry that could create a duplicate.
  const recoverPlacedOrder = async (expectedTotal) => {
    const orders = await fetchOrders();
    const cutoff = Date.now() - 2 * 60 * 1000;
    const recent = orders
      .filter((order) => {
        if (order.status !== 'PENDING') return false;
        const createdAt = new Date(order.createdAt).getTime();
        return Number.isNaN(createdAt) || createdAt >= cutoff;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (recent.length === 1) return recent[0];
    if (recent.length > 1 && expectedTotal !== null && expectedTotal !== undefined) {
      const matching = recent.filter(
        (order) => Number(order.totalAmount) === Number(expectedTotal),
      );
      if (matching.length === 1) return matching[0];
    }
    return null;
  };

  const handleAddressChange = (event) => {
    const { name, value } = event.target;
    setAddress((current) => ({ ...current, [name]: value }));
    setAddressError('');
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    if (placingRef.current) return;

    const requiredFields = [
      ['shippingName', 'Recipient name'],
      ['shippingAddressLine1', 'Street address'],
      ['shippingCity', 'City'],
      ['shippingState', 'State'],
      ['shippingPincode', 'PIN code'],
      ['shippingCountry', 'Country'],
    ];
    const missingField = requiredFields.find(([field]) => !address[field].trim());
    if (missingField) {
      setAddressError(`${missingField[1]} is required.`);
      return;
    }
    if (!/^[0-9]{4,10}$/.test(address.shippingPincode.trim())) {
      setAddressError('PIN code must contain 4–10 digits.');
      return;
    }

    setAddressError('');
    setFormError('');
    placingRef.current = true;
    setPlacing(true);

    try {
      const normalizedAddress = Object.fromEntries(
        Object.entries(address).map(([field, value]) => [field, value.trim()]),
      );
      const order = await checkoutCart(normalizedAddress);
      // The backend empties the cart in the same transaction as the order.
      setSharedCart(null);
      setPlacedOrder(order);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      if (!error.response) {
        let recovered = null;
        try {
          recovered = await recoverPlacedOrder(state.cart?.totalPrice);
        } catch (recoveryError) {
          if (recoveryError.response?.status === 401) {
            logout();
            return;
          }
        }
        if (recovered) {
          setSharedCart(null);
          setPlacedOrder(recovered);
          return;
        }
        setFormError(
          'The connection was interrupted while placing your order. If the order was created, it will appear in your order history — check there before trying again, as retrying may create a duplicate.',
        );
        return;
      }
      setFormError(getApiErrorMessage(error));
      if (error.response?.status === 400) {
        // The cart changed on the server (emptied, or holds an inactive product).
        try {
          const fresh = await fetchCart();
          setState({ key: requestKey, cart: fresh, error: '' });
          setSharedCart(fresh);
        } catch {
          // The form error above already explains the problem.
        }
      }
    } finally {
      placingRef.current = false;
      setPlacing(false);
    }
  };

  const handlePay = async () => {
    if (payingRef.current || !placedOrder) return;

    payingRef.current = true;
    setPaying(true);
    setPaymentError('');

    try {
      const payment = await initiatePayment(placedOrder.id);
      setPaymentResult(payment);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      setPaymentError(getApiErrorMessage(error));
    } finally {
      payingRef.current = false;
      setPaying(false);
    }
  };

  const busy = placing || paying;

  return (
    <section className="cm-checkout">
      <div className="cm-container">
        <header className="cm-checkout__header">
          <span className="cm-eyebrow">Secure checkout</span>
          <h1>Checkout</h1>
          <p className="cm-checkout__subtitle">
          Confirm your delivery details and place your order.
          </p>
        </header>

        {isLoading ? (
          <CheckoutSkeleton />
        ) : placedOrder ? (
          paymentSettled ? (
            <div className="cm-checkout__done" role="status">
              <span className="cm-checkout__done-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m4.5 12.5 5 5 10-11" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <h2>Order placed — payment complete</h2>
              <p>
                Order <strong>#{placedOrder.id}</strong> is paid.
              </p>
              <div className="cm-checkout__done-badges">
                <OrderStatusBadge status={placedOrder.status} />
                <PaymentStatusBadge status={paymentResult.status} />
              </div>
              <div className="cm-checkout__done-actions">
                <Button to={`/orders/${placedOrder.id}`}>View order details</Button>
                <Button to="/marketplace" variant="outline">
                  Continue shopping
                </Button>
              </div>
            </div>
          ) : (
            <div className="cm-checkout__layout">
              <div className="cm-checkout__panel">
                <h2>Payment</h2>
                <p className="cm-checkout__panel-sub">
                  Order <strong>#{placedOrder.id}</strong> was placed.
                </p>

                <p className="cm-checkout__note">
                  Start payment securely with the payment provider configured for ProductVerse.
                </p>

                {paymentResult && (
                  <p className="cm-checkout__note" role="status">
                    Payment status: {paymentResult.status || 'initiated'}.
                    {paymentResult.provider ? ` Provider: ${paymentResult.provider}.` : ''}
                  </p>
                )}

                {paymentError && (
                  <p className="cm-checkout__form-error" role="alert">
                    {paymentError}
                  </p>
                )}

                <div className="cm-checkout__actions">
                  <Button onClick={handlePay} disabled={busy}>
                    {paying ? 'Starting payment…' : `Pay ${formatPrice(placedOrder.totalAmount)}`}
                  </Button>
                  {paymentResult?.checkoutUrl && (
                    <a
                      className="cm-checkout__payment-link"
                      href={paymentResult.checkoutUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Continue with {paymentResult.provider || 'payment provider'}
                    </a>
                  )}
                  <Button to={`/orders/${placedOrder.id}`} variant="outline" disabled={paying}>
                    Pay later
                  </Button>
                </div>
              </div>

              <aside className="cm-checkout__panel cm-checkout__summary-panel">
                <h2>Order summary</h2>
                <div className="cm-checkout__badges">
                  <OrderStatusBadge status={placedOrder.status} />
                  <PaymentStatusBadge status={placedOrder.paymentStatus} />
                </div>
                <SummaryLines
                  lines={placedOrder.items.map((item) => ({
                    key: item.id,
                    name: item.productName || 'Product',
                    quantity: item.quantity,
                    subtotal: item.subtotal,
                  }))}
                />
                <div className="cm-checkout__total">
                  <span>Total</span>
                  <strong>{formatPrice(placedOrder.totalAmount)}</strong>
                </div>
                <div className="cm-checkout__echo">
                  <h3>Ship to</h3>
                  <p>{placedOrder.shippingAddress}</p>
                </div>
                <Link className="cm-checkout__back" to="/orders">
                  View all orders
                </Link>
              </aside>
            </div>
          )
        ) : state.error ? (
          <CheckoutState
            tone="error"
            title="We couldn't load your cart"
            message={state.error}
          >
            <div className="cm-checkout__state-actions">
              <Button onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>
              <Button to="/cart" variant="outline">
                Go to your cart
              </Button>
            </div>
          </CheckoutState>
        ) : items.length === 0 ? (
          <CheckoutState
            title="Nothing to check out"
            message="Your cart is empty. Browse the marketplace and add products before checking out."
          >
            <div className="cm-checkout__state-actions">
              <Button to="/marketplace">Browse products</Button>
              <Button to="/cart" variant="outline">
                Go to your cart
              </Button>
            </div>
          </CheckoutState>
        ) : (
          <div className="cm-checkout__layout">
            <form className="cm-checkout__panel" onSubmit={handlePlaceOrder} noValidate>
              <h2>Delivery details</h2>
              <div className="cm-checkout__field">
                <label htmlFor="checkout-name">Recipient name</label>
                <input id="checkout-name" name="shippingName" value={address.shippingName} onChange={handleAddressChange} maxLength={255} required />
              </div>
              <div className="cm-checkout__field">
                <label htmlFor="checkout-line1">Address line 1</label>
                <input id="checkout-line1" name="shippingAddressLine1" value={address.shippingAddressLine1} onChange={handleAddressChange} maxLength={500} required />
              </div>
              <div className="cm-checkout__field">
                <label htmlFor="checkout-line2">Address line 2 (optional)</label>
                <input id="checkout-line2" name="shippingAddressLine2" value={address.shippingAddressLine2} onChange={handleAddressChange} maxLength={255} />
              </div>
              <div className="cm-checkout__field">
                <label htmlFor="checkout-city">City</label>
                <input id="checkout-city" name="shippingCity" value={address.shippingCity} onChange={handleAddressChange} maxLength={100} required />
              </div>
              <div className="cm-checkout__field">
                <label htmlFor="checkout-state">State</label>
                <input id="checkout-state" name="shippingState" value={address.shippingState} onChange={handleAddressChange} maxLength={100} required />
              </div>
              <div className="cm-checkout__field">
                <label htmlFor="checkout-pincode">PIN code</label>
                <input id="checkout-pincode" name="shippingPincode" value={address.shippingPincode} onChange={handleAddressChange} inputMode="numeric" pattern="[0-9]{4,10}" maxLength={10} required />
              </div>
              <div className="cm-checkout__field">
                <label htmlFor="checkout-country">Country</label>
                <input id="checkout-country" name="shippingCountry" value={address.shippingCountry} onChange={handleAddressChange} maxLength={100} required />
              </div>
              <div className="cm-checkout__field">
                <label htmlFor="checkout-phone">Phone (optional)</label>
                <input id="checkout-phone" name="shippingPhone" value={address.shippingPhone} onChange={handleAddressChange} maxLength={20} autoComplete="tel" />
              </div>
              {addressError && (
                <p className="cm-checkout__form-error" role="alert">{addressError}</p>
              )}

              {formError && (
                <p className="cm-checkout__form-error cm-checkout__form-error--block" role="alert">
                  {formError}
                </p>
              )}

              <div className="cm-checkout__actions">
                <Button type="submit" disabled={busy}>
                  {placing ? 'Placing order…' : 'Place order'}
                </Button>
                <Button to="/cart" variant="outline" disabled={placing}>
                  Back to cart
                </Button>
              </div>
            </form>

            <aside className="cm-checkout__panel cm-checkout__summary-panel">
              <h2>Order summary</h2>
              <SummaryLines
                lines={items.map((item) => ({
                  key: item.id,
                  name: item.productName || 'Product',
                  quantity: item.quantity,
                  subtotal: item.subtotal,
                }))}
              />
              <div className="cm-checkout__total">
                <span>Total</span>
                <strong>{formatPrice(state.cart?.totalPrice)}</strong>
              </div>
              <p className="cm-checkout__summary-note">
                Totals come straight from the store — prices and quantities in your cart are
                server-calculated.
              </p>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}

export default CheckoutPage;


