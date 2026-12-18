import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../common/Button';
import Dialog from '../common/Dialog';
import { addCartItem } from '../../services/cart';
import { fetchMarketplaceVariants } from '../../services/catalog';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { formatPrice } from '../../utils/format';
import './DesignBuyDialog.css';

function describeVariant(variant) {
  const color = variant.color || 'Default color';
  const size = variant.size || 'One size';
  return `${color} · ${size} — ${formatPrice(variant.price)}`;
}

function DesignBuyDialog({ design, onClose, onUnauthorized }) {
  const navigate = useNavigate();
  const [variants, setVariants] = useState({ key: null, items: [], error: '' });
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [formError, setFormError] = useState('');
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const key = String(reloadKey);

    fetchMarketplaceVariants(design.productId, { signal: controller.signal })
      .then((items) => {
        if (controller.signal.aborted) return;
        setVariants({ key, items: Array.isArray(items) ? items : [], error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setVariants({ key, items: [], error: getApiErrorMessage(error) });
      });

    return () => controller.abort();
  }, [design.productId, reloadKey]);

  const variantsLoading = variants.key !== String(reloadKey);
  const selectedVariant = variants.items.find(
    (variant) => String(variant.id) === selectedVariantId,
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (pendingRef.current) return;

    if (!selectedVariant) {
      setFormError('Select an option before adding to the cart.');
      return;
    }

    const parsedQuantity = Number(String(quantity).trim());
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setFormError('Quantity must be a whole number of at least 1.');
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setFormError('');

    try {
      await addCartItem({
        variantId: selectedVariant.id,
        quantity: parsedQuantity,
        designId: design.id,
      });
      onClose();
      navigate('/cart');
    } catch (submitError) {
      if (submitError.response?.status === 401) {
        onUnauthorized();
        return;
      }
      const fieldErrors = getApiFieldErrors(submitError, ['variantId', 'quantity', 'designId']);
      if (fieldErrors.variantId || fieldErrors.quantity || fieldErrors.designId) {
        setFormError(
          fieldErrors.variantId || fieldErrors.quantity || fieldErrors.designId,
        );
      } else {
        setFormError(getApiErrorMessage(submitError));
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  return (
    <Dialog title="Buy this design" eyebrow="Custom order" onClose={onClose}>
      <p className="cm-designbuy__context">
        <strong>{design.name}</strong> on{' '}
        {design.productName || `product #${design.productId}`}
      </p>

      <p className="cm-designbuy__note">
        Your saved artwork is attached to this order. Pick a color and size, and the cart item
        keeps the design linked through checkout.
      </p>

      {variantsLoading ? (
        <p className="cm-designbuy__status" role="status">
          Loading options…
        </p>
      ) : variants.error ? (
        <div className="cm-designbuy__status" role="alert">
          <p>{variants.error}</p>
          <button
            type="button"
            className="cm-designbuy__retry"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Retry
          </button>
        </div>
      ) : variants.items.length === 0 ? (
        <p className="cm-designbuy__status" role="status">
          This product has no purchasable options yet, so this design can&apos;t be added to the
          cart right now.
        </p>
      ) : (
        <form className="cm-designbuy__form" onSubmit={handleSubmit} noValidate>
          <label className="cm-designbuy__label" htmlFor="designbuy-variant">
            Option
          </label>
          <select
            id="designbuy-variant"
            className="cm-designbuy__select"
            value={selectedVariantId}
            onChange={(event) => {
              setSelectedVariantId(event.target.value);
              setFormError('');
            }}
            disabled={pending}
          >
            <option value="">Select an option…</option>
            {variants.items.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {describeVariant(variant)}
              </option>
            ))}
          </select>

          <label className="cm-designbuy__label" htmlFor="designbuy-quantity">
            Quantity
          </label>
          <input
            id="designbuy-quantity"
            className="cm-designbuy__quantity"
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
              setFormError('');
            }}
            disabled={pending}
          />

          {formError && (
            <p className="cm-designbuy__error" role="alert">
              {formError}
            </p>
          )}

          <div className="cm-designbuy__actions">
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? 'Adding…' : 'Add to cart'}
            </Button>
            <Button variant="ghost" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

export default DesignBuyDialog;
