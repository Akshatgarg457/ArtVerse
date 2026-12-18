import api from './api';
import { resolvePreviewUrl } from '../utils/previewUrl';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapCart(cart = {}) {
  let localById = new Map();
  try {
    const local = JSON.parse(localStorage.getItem('pv_saved_designs') || '[]');
    if (Array.isArray(local)) localById = new Map(local.map(design => [String(design.id), design]));
  } catch {
    // The server cart still works when this browser has no local design cache.
  }
  const items = (cart.items ?? []).map((item) => {
    const local = localById.get(String(item.designId));
    return {
      ...item,
      id: item.itemId ?? item.id,
      imageUrl: item.productThumbnailUrl ?? item.imageUrl ?? null,
      designStyle: item.designStyle || local?.typeName || null,
      designColor: item.designColor || local?.color || null,
      designPreviewUrl: resolvePreviewUrl(item.designPreviewUrl) ||
        local?.frontPreviewUrl || local?.backPreviewUrl || local?.thumbnailUrl || null,
      designPreviewSide: item.designPreviewUrl ? item.designPreviewSide :
        local?.frontPreviewUrl ? 'front' : local?.backPreviewUrl ? 'back' : 'front',
      price: item.unitPrice,
      subtotal: item.lineTotal ?? null,
      variantLabel: [item.color, item.size, item.fit].filter(Boolean).join(' / '),
    };
  });
  return {
    ...cart,
    items,
    subtotal: cart.subtotal ?? null,
    totalPrice: cart.subtotal ?? null,
    itemCount: cart.totalItems ?? items.reduce((total, item) => total + item.quantity, 0),
    currency: 'INR',
  };
}

export async function fetchCart({ signal } = {}) {
  const { data } = await api.get('/cart', { signal });
  return mapCart(unwrap({ data }));
}

export async function addCartItem({ variantId, quantity, designId }) {
  const payload = { variantId, quantity };
  if (designId != null) {
    payload.designId = designId;
  }
  const { data } = await api.post('/cart/items', payload);
  return mapCart(unwrap({ data }));
}

export async function updateCartItem(itemId, quantity) {
  const { data } = await api.patch(`/cart/items/${itemId}`, { quantity });
  return mapCart(unwrap({ data }));
}

export async function removeCartItem(itemId) {
  const { data } = await api.delete(`/cart/items/${itemId}`);
  return mapCart(unwrap({ data }));
}

export async function clearCart() {
  const { data } = await api.delete('/cart');
  return mapCart(unwrap({ data }));
}
