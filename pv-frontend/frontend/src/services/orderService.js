/**
 * Order service.
 *
 * POST /orders/checkout        place order (auth)
 * GET  /orders                 order history (auth)
 * GET  /orders/{id}            order detail (auth)
 * POST /orders/{id}/cancel     cancel (auth)
 *
 * POST /payments/orders/{orderId}/initiate   initiate payment (auth)
 */
import api from './api.js'

function mapOrder(dto) {
  return {
    id:          dto.id,
    orderNumber: dto.orderNumber,
    status:      dto.status,
    currency:    dto.currency ?? 'INR',
    subtotal:    dto.subtotal ?? null,
    shipping:    dto.shippingCost ?? dto.shipping ?? null,
    tax:         dto.tax ?? null,
    total:       dto.totalAmount ?? dto.total ?? null,
    createdAt:   dto.createdAt,
    shippingAddress: dto.shippingAddress ? {
      fullName:   dto.shippingAddress.shippingName ?? dto.shippingName,
      line1:      dto.shippingAddress.line1 ?? dto.shippingAddressLine1,
      line2:      dto.shippingAddress.line2 ?? dto.shippingAddressLine2,
      city:       dto.shippingAddress.city ?? dto.shippingCity,
      state:      dto.shippingAddress.state ?? dto.shippingState,
      postalCode: dto.shippingAddress.postalCode ?? dto.shippingPincode,
      country:    dto.shippingAddress.country ?? dto.shippingCountry,
    } : {
      fullName:   dto.shippingName,
      line1:      dto.shippingAddressLine1,
      line2:      dto.shippingAddressLine2,
      city:       dto.shippingCity,
      state:      dto.shippingState,
      postalCode: dto.shippingPincode,
      country:    dto.shippingCountry,
    },
    items: (dto.items ?? []).map((i) => ({
      id:           i.id,
      productId:    i.productId,
      variantId:    i.variantId,
      productName:  i.productName,
      variantLabel: i.variantLabel ?? null,
      designId:     i.designId ?? null,
      designName:   i.designName ?? null,
      unitPrice:    i.unitPrice,
      quantity:     i.quantity,
      lineTotal:    i.lineTotal ?? (i.unitPrice != null ? i.unitPrice * i.quantity : null),
    })),
  }
}

export const orderService = {
  async checkout(shippingData) {
    const body = {
      shippingName:         shippingData.name,
      shippingAddressLine1: shippingData.line1,
      shippingAddressLine2: shippingData.line2 ?? '',
      shippingCity:         shippingData.city,
      shippingState:        shippingData.state,
      shippingPincode:      shippingData.pincode,
      shippingCountry:      shippingData.country,
      shippingPhone:        shippingData.phone ?? '',
      notes:                shippingData.notes ?? '',
    }
    const { data } = await api.post('/orders/checkout', body)
    return mapOrder(data.data)
  },

  async list(opts = {}) {
    const { data } = await api.get('/orders', {
      params: { page: opts.page ?? 0, size: opts.size ?? 10 },
    })
    const page = data.data
    return {
      items:         (page.content ?? page.items ?? []).map(mapOrder),
      totalElements: page.totalElements ?? 0,
      totalPages:    page.totalPages ?? 1,
    }
  },

  async get(id) {
    const { data } = await api.get(`/orders/${id}`)
    return mapOrder(data.data)
  },

  async cancel(id, reason = '') {
    const { data } = await api.post(`/orders/${id}/cancel`, null, { params: { reason } })
    return mapOrder(data.data)
  },

  async initiatePayment(orderId) {
    const { data } = await api.post(`/payments/orders/${orderId}/initiate`)
    return data.data  // { paymentId, provider, amount, currency, providerData? }
  },
}
