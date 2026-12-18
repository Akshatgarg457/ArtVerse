import api from './api';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapCart(cart = {}) {
  const items = (cart.items ?? []).map((item) => ({
    ...item,
    id: item.itemId ?? item.id,
    imageUrl: item.productThumbnailUrl ?? item.imageUrl ?? null,
    price: item.unitPrice,
    subtotal: item.lineTotal ?? null,
    variantLabel: [item.color, item.size, item.fit].filter(Boolean).join(' / '),
  }));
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
