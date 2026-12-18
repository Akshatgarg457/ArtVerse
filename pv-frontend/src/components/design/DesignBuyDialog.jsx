import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../common/Button';
import Dialog from '../common/Dialog';
import { addCartItem } from '../../services/cart';
import { fetchMarketplaceProduct, fetchMarketplaceProducts, fetchMarketplaceVariants } from '../../services/catalog';
import { saveDesignWithPreviewFallback } from '../../services/designs';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { formatPrice } from '../../utils/format';
import { productMatchesStudioType, studioCategoryForDesign, studioTypeForDesign } from '../../utils/studioProductMatch';
import './DesignBuyDialog.css';

function describeVariant(variant) {
  const color = variant.color || 'Default color';
  const size = variant.size || 'One size';
  return `${color} · ${size} — ₹${formatPrice(variant.price)}`;
}

function categoryMatches(productCategory, designCategory) {
  const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const product = normalize(productCategory);
  const design = normalize(designCategory);
  return Boolean(product && design && (product === design || design.includes(product)));
}

function preparePreview(src) {
  if (!src?.startsWith('data:image/svg+xml')) return Promise.resolve(src || null);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      canvas.getContext('2d').drawImage(image, 0, 0, 512, 512);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => reject(new Error('Could not prepare the saved artwork for checkout.'));
    image.src = src;
  });
}

function DesignBuyDialog({ design, onClose, onUnauthorized }) {
  const navigate = useNavigate();
  const [variants, setVariants] = useState({ key: null, items: [], product: null, error: '' });
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [formError, setFormError] = useState('');
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const key = String(reloadKey);

    const load = async () => {
      const numericId = Number(design.productId);
      if (Number.isInteger(numericId) && numericId > 0) {
        let linkedProduct;
        try {
          linkedProduct = await fetchMarketplaceProduct(numericId, { signal: controller.signal });
        } catch (error) {
          if (error.response?.status === 404) return { items: [], product: null };
          throw error;
        }
        if (linkedProduct.status !== 'PUBLISHED' || linkedProduct.customizable === false) {
          return { items: [], product: linkedProduct };
        }
        const items = await fetchMarketplaceVariants(linkedProduct.id, { signal: controller.signal });
        return {
          items: items.filter(item => item.stock == null || item.stock > 0),
          product: linkedProduct,
        };
      }
      const products = await fetchMarketplaceProducts({ signal: controller.signal });
      const category = studioCategoryForDesign(design)?.name || design.categoryId || design.productName;
      const typeId = studioTypeForDesign(design)?.id;
      const matching = products.filter(product => product.customizable !== false &&
        categoryMatches(product.categoryName, category) &&
        productMatchesStudioType(product, typeId));
      for (const product of matching) {
        const items = await fetchMarketplaceVariants(product.id, { signal: controller.signal });
        const available = items.filter(item => item.stock == null || item.stock > 0);
        if (available.length) return { items: available, product };
      }
      return { items: [], product: null };
    };
    load()
      .then(({ items, product }) => {
        if (controller.signal.aborted) return;
        setVariants({ key, items: Array.isArray(items) ? items : [], product, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setVariants({ key, items: [], product: null, error: getApiErrorMessage(error) });
      });

    return () => controller.abort();
  }, [design, reloadKey]);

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
      let designId = design.id;
      const serverDesignId = Number(design.id);
      if (!design.status && !(Number.isInteger(serverDesignId) && serverDesignId > 0 && serverDesignId < 1_000_000_000_000)) {
        const frontPreview = await preparePreview(
          design.frontPreviewUrl || design.thumbnailUrl || design.thumbnail,
        );
        const backPreview = await preparePreview(design.backPreviewUrl);
        const { design: saved, previewSkipped } = await saveDesignWithPreviewFallback({
          name: design.name,
          productId: variants.product.id,
          selectedColor: design.color,
          selectedSize: selectedVariant.size,
          selectedSleeveType: studioTypeForDesign(design)?.name || null,
          frontArtworkJson: design.frontArtworkJson
            ? JSON.stringify(design.frontArtworkJson) : null,
          backArtworkJson: design.backArtworkJson
            ? JSON.stringify(design.backArtworkJson) : null,
          frontPreviewUrl: frontPreview,
          backPreviewUrl: backPreview,
          designData: JSON.stringify({
            front: design.frontArtworkJson,
            back: design.backArtworkJson,
          }),
        });
        if (previewSkipped) {
          console.warn('The running backend only accepts short preview URLs; artwork remains in the browser until the backend is updated.');
        }
        designId = saved.id;
        try {
          const local = JSON.parse(localStorage.getItem('pv_saved_designs') || '[]');
          localStorage.setItem('pv_saved_designs', JSON.stringify(local.map(item =>
            String(item.id) === String(design.id)
              ? { ...item, id: designId, productId: variants.product.id, status: saved.status }
              : item,
          )));
        } catch {
          // The design is already saved on the server.
        }
      }
      await addCartItem({
        variantId: selectedVariant.id,
        quantity: parsedQuantity,
        designId,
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
        {variants.product?.name || design.productName || 'your selected product'}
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
        <div className="cm-designbuy__status" role="status">
          <p>This design style is not available as a matching marketplace product yet. It cannot be added as a different product.</p>
          <Button to="/marketplace" variant="outline" size="sm">Browse marketplace</Button>
        </div>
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
