import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/common/Button';
import ProductImage from '../../components/marketplace/ProductImage';
import { addCartItem } from '../../services/cart';
import {
  fetchMarketplaceProduct,
  fetchMarketplaceVariants,
} from '../../services/catalog';
import { useCart } from '../../context/CartContext';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { formatPrice } from '../../utils/format';
import './ProductDetailsPage.css';

function getStockStatus(stock) {
  if (stock === null || stock === undefined) {
    return { label: 'Not specified', tone: 'is-neutral' };
  }
  if (stock === 0) {
    return { label: 'Out of stock', tone: 'is-out' };
  }
  if (stock > 0) {
    return { label: `${stock} in stock`, tone: 'is-in' };
  }
  return { label: 'Not specified', tone: 'is-neutral' };
}

function VariantTable({ variants }) {
  return (
    <div className="cm-product__table-wrap">
      <table className="cm-product__variant-table">
        <caption className="cm-sr-only">Available colors, sizes, prices and stock</caption>
        <thead>
          <tr>
            <th scope="col">Color</th>
            <th scope="col">Size</th>
            <th scope="col">Price</th>
            <th scope="col">Stock</th>
          </tr>
        </thead>
        <tbody>
          {variants.map((variant) => {
            const stock = getStockStatus(variant.stock);
            return (
              <tr key={variant.id}>
                <td data-label="Color">{variant.color || '—'}</td>
                <td data-label="Size">{variant.size || '—'}</td>
                <td data-label="Price">{formatPrice(variant.price)}</td>
                <td data-label="Stock">
                  <span className={`cm-product__stock ${stock.tone}`}>{stock.label}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function describeVariant(variant) {
  const color = variant.color || 'Default color';
  const size = variant.size || 'One size';
  return `${color} · ${size} — ${formatPrice(variant.price)}`;
}

function AddToCartPanel({ product, variants }) {
  const { cart, refresh } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [adding, setAdding] = useState(false);
  const addingRef = useRef(false);

  const selectedVariant =
    variants.find((variant) => String(variant.id) === selectedVariantId) || null;
  const stock = selectedVariant ? getStockStatus(selectedVariant.stock) : null;
  const alreadyInCart = Boolean(
    cart &&
      Array.isArray(cart.items) &&
      cart.items.some((item) => item?.productId === product.id),
  );

  const handleVariantChange = (event) => {
    setSelectedVariantId(event.target.value);
    setError('');
    setSuccess('');
  };

  const handleQuantityChange = (event) => {
    setQuantity(event.target.value);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (addingRef.current) return;

    if (!selectedVariant) {
      setError('Select an option before adding to the cart.');
      return;
    }

    const parsedQuantity = Number(String(quantity).trim());
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setError('Quantity must be a whole number of at least 1.');
      return;
    }

    addingRef.current = true;
    setAdding(true);
    setError('');
    setSuccess('');

    try {
      await addCartItem({ variantId: selectedVariant.id, quantity: parsedQuantity });
      refresh();
      setSuccess(
        alreadyInCart
          ? `Cart updated with ${product.name}.`
          : `${product.name} was added to your cart.`,
      );
    } catch (submitError) {
      if (submitError.response?.status === 401) {
        navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
        return;
      }
      const fieldErrors = getApiFieldErrors(submitError, ['variantId', 'quantity']);
      if (fieldErrors.variantId || fieldErrors.quantity) {
        setError(fieldErrors.variantId || fieldErrors.quantity);
      } else if (submitError.response?.status === 404) {
        setError('This option is no longer available. Refresh and pick another.');
      } else {
        setError(getApiErrorMessage(submitError));
      }
    } finally {
      addingRef.current = false;
      setAdding(false);
    }
  };

  return (
    <form className="cm-product__purchase" onSubmit={handleSubmit} noValidate>
      <h2 className="cm-product__purchase-title">Buy this product</h2>

      <div className="cm-product__purchase-row">
        <label htmlFor="variant-select">Option</label>
        <select
          id="variant-select"
          value={selectedVariantId}
          onChange={handleVariantChange}
          disabled={adding}
        >
          <option value="">Select an option…</option>
          {variants.map((variant) => (
            <option key={variant.id} value={variant.id}>
              {describeVariant(variant)}
            </option>
          ))}
        </select>
      </div>

      <div className="cm-product__purchase-row cm-product__purchase-row--quantity">
        <label htmlFor="cart-quantity">Quantity</label>
        <input
          id="cart-quantity"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={quantity}
          onChange={handleQuantityChange}
          disabled={adding}
          aria-invalid={Boolean(error)}
        />
      </div>

      {selectedVariant && stock && (
        <p className="cm-product__purchase-meta">
          <span className={`cm-product__stock ${stock.tone}`}>{stock.label}</span>
          <span>
            <strong>{formatPrice(selectedVariant.price)}</strong> each
          </span>
        </p>
      )}

      <Button type="submit" variant="primary" disabled={adding}>
        {adding ? 'Adding…' : 'Add to cart'}
      </Button>

      {error && (
        <p className="cm-product__purchase-error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="cm-product__purchase-success" role="status">
          {success} <Link to="/cart">View cart</Link>
        </p>
      )}
    </form>
  );
}

function ProductDetailsSkeleton() {
  return (
    <section className="cm-product">
      <div className="cm-container">
        <div className="cm-product__loading" role="status" aria-live="polite">
          <span className="cm-sr-only">Loading product details…</span>
          <div className="cm-product__layout" aria-hidden="true">
            <span className="cm-skeleton cm-product__skeleton-media" />
            <div className="cm-product__skeleton-info">
              <span className="cm-skeleton cm-product__skeleton-line cm-product__skeleton-line--chip" />
              <span className="cm-skeleton cm-product__skeleton-line cm-product__skeleton-line--title" />
              <span className="cm-skeleton cm-product__skeleton-line cm-product__skeleton-line--price" />
              <span className="cm-skeleton cm-product__skeleton-line" />
              <span className="cm-skeleton cm-product__skeleton-line" />
              <span className="cm-skeleton cm-product__skeleton-line cm-product__skeleton-line--short" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductNotFound() {
  return (
    <section className="cm-product">
      <div className="cm-container cm-product__state-wrap">
        <div className="cm-product__state">
          <span className="cm-product__state-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M8 4 4 6.5 5.5 10l2-.8V20h9V9.2l2 .8L20 6.5 16 4a4 4 0 0 1-8 0Z" strokeLinejoin="round" />
              <path d="m10 13 4 4m0-4-4 4" strokeLinecap="round" />
            </svg>
          </span>
          <h1>Product not found</h1>
          <p>
            This product does not exist or is no longer available in the marketplace.
          </p>
          <Button to="/marketplace" variant="primary">
            Back to Marketplace
          </Button>
        </div>
      </div>
    </section>
  );
}

function ProductErrorState({ message, onRetry }) {
  return (
    <section className="cm-product">
      <div className="cm-container cm-product__state-wrap">
        <div className="cm-product__state" role="alert">
          <span className="cm-product__state-icon cm-product__state-icon--error" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M12 4 2.8 20h18.4L12 4Z" strokeLinejoin="round" />
              <path d="M12 9.5v4.5" strokeLinecap="round" />
              <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <h1>We couldn&apos;t load this product</h1>
          <p>{message}</p>
          <div className="cm-product__state-actions">
            <Button variant="primary" onClick={onRetry}>
              Try again
            </Button>
            <Button to="/marketplace" variant="outline">
              Back to Marketplace
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductDetailsPage() {
  const { productId } = useParams();
  const isValidId = /^\d+$/.test(productId ?? '');
  const numericId = isValidId ? Number(productId) : null;

  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(null);
  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [productError, setProductError] = useState('');
  const [variantsError, setVariantsError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const requestKey = isValidId ? `${numericId}:${reloadKey}` : null;
  const isLoading = requestKey !== null && loadedKey !== requestKey;

  useEffect(() => {
    if (!isValidId) return undefined;

    const controller = new AbortController();
    const key = `${numericId}:${reloadKey}`;

    Promise.allSettled([
      fetchMarketplaceProduct(numericId, { signal: controller.signal }),
      fetchMarketplaceVariants(numericId, { signal: controller.signal }),
    ]).then(([productResult, variantsResult]) => {
      if (controller.signal.aborted) return;

      setLoadedKey(key);

      if (productResult.status === 'rejected') {
        setProduct(null);
        setVariants([]);
        setVariantsError('');
        if (productResult.reason?.response?.status === 404) {
          setNotFound(true);
          setProductError('');
        } else {
          setNotFound(false);
          setProductError(getApiErrorMessage(productResult.reason));
        }
        return;
      }

      setProduct(productResult.value);
      setProductError('');
      setNotFound(false);

      if (variantsResult.status === 'fulfilled') {
        setVariants(variantsResult.value);
        setVariantsError('');
      } else {
        setVariants([]);
        setVariantsError(getApiErrorMessage(variantsResult.reason));
      }
    });

    return () => controller.abort();
  }, [isValidId, numericId, reloadKey]);

  const retry = () => setReloadKey((key) => key + 1);

  if (!isValidId) return <ProductNotFound />;
  if (isLoading) return <ProductDetailsSkeleton />;
  if (notFound) return <ProductNotFound />;
  if (productError) return <ProductErrorState message={productError} onRetry={retry} />;
  if (!product) return <ProductNotFound />;

  return (
    <section className="cm-product">
      <div className="cm-container">
        <nav className="cm-product__breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/marketplace">Marketplace</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="cm-product__layout">
          <div className="cm-product__media">
            <ProductImage
              src={product.imageUrl}
              alt={`${product.name} product`}
              loading="eager"
            />
          </div>

          <div className="cm-product__info">
            {product.categoryName && (
              <span className="cm-product__category">{product.categoryName}</span>
            )}
            <h1 className="cm-product__name">{product.name}</h1>

            <div className="cm-product__price">
              <span>Base price</span>
              <strong>{formatPrice(product.basePrice)}</strong>
            </div>

            <p className="cm-product__description">
              {product.description || 'No description has been provided for this product.'}
            </p>

            {!variantsError && variants.length > 0 && (
              <AddToCartPanel key={product.id} product={product} variants={variants} />
            )}
            {!variantsError && variants.length === 0 && (
              <p className="cm-product__purchase-note">
                This product has no purchasable options yet, so it can&apos;t be added to the
                cart.
              </p>
            )}

            <div className="cm-product__customize">
              {product.customizable ? (
                <Button
                  to={`/design-studio?productId=${product.id}`}
                  variant="primary"
                  size="lg"
                >
                  Customize this product
                </Button>
              ) : (
                <p className="cm-product__customize-note">
                  This product is not available for customization.
                </p>
              )}
            </div>

            <dl className="cm-product__facts">
              <div>
                <dt>Customization</dt>
                <dd>{product.customizable ? 'Available' : 'Not available'}</dd>
              </div>
              <div>
                <dt>Available options</dt>
                <dd>
                  {variantsError
                    ? 'Unavailable'
                    : variants.length > 0
                      ? `${variants.length} ${variants.length === 1 ? 'option' : 'options'}`
                      : 'Standard option'}
                </dd>
              </div>
            </dl>

          </div>
        </div>

        <section className="cm-product__variants" aria-labelledby="product-variants-title">
          <div className="cm-product__section-head">
            <h2 id="product-variants-title">Available options</h2>
            <p>Sizes, colors, prices and stock as listed by the seller.</p>
          </div>

          {variantsError ? (
            <div className="cm-product__variant-message" role="alert">
              <p>Options could not be loaded. {variantsError}</p>
              <Button variant="outline" onClick={retry}>
                Retry
              </Button>
            </div>
          ) : variants.length === 0 ? (
            <p className="cm-product__no-variants">
              No variants are listed for this product. It is offered at the base price shown above.
            </p>
          ) : (
            <VariantTable variants={variants} />
          )}
        </section>
      </div>
    </section>
  );
}

export default ProductDetailsPage;
