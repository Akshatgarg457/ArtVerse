import api from './api';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapOrder(order) {
  return {
    ...order,
    shippingCharge: order.shippingCharge ?? 0,
    taxAmount: order.taxAmount ?? 0,
    paymentStatus: order.paymentStatus ?? null,
    shippingAddress: [
      order.shippingAddressLine1,
      order.shippingAddressLine2,
      order.shippingCity,
      order.shippingState,
      order.shippingPincode,
      order.shippingCountry,
    ]
      .filter(Boolean)
      .join(', '),
    items: (order.items ?? []).map((item) => ({
      ...item,
      id: item.id ?? item.itemId,
      price: item.unitPrice,
      subtotal: item.lineTotal ?? null,
      imageUrl: item.thumbnailUrl ?? null,
    })),
  };
}

export async function checkoutCart(shippingAddress) {
  const { data } = await api.post('/orders/checkout', shippingAddress);
  return mapOrder(unwrap({ data }));
}

export async function fetchOrders({ signal } = {}) {
  const { data } = await api.get('/orders', { params: { page: 0, size: 50 }, signal });
  const page = unwrap({ data });
  return (page.content ?? page.items ?? []).map(mapOrder);
}

export async function fetchOrder(orderId, { signal } = {}) {
  const { data } = await api.get(`/orders/${orderId}`, { signal });
  return mapOrder(unwrap({ data }));
}

export async function cancelOrder(orderId, reason = '') {
  const { data } = await api.post(`/orders/${orderId}/cancel`, null, {
    params: reason ? { reason } : undefined,
  });
  return mapOrder(unwrap({ data }));
}

export async function initiatePayment(orderId) {
  const { data } = await api.post(`/payments/orders/${orderId}/initiate`);
  return unwrap({ data });
}

