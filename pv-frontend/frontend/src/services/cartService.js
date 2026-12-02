/**
 * Cart service.
 *
 * GET    /cart              — get cart
 * POST   /cart/items        — add item { variantId, designId?, quantity }
 * PATCH  /cart/items/{id}   — update quantity { quantity }
 * DELETE /cart/items/{id}   — remove item
 * DELETE /cart              — clear cart
 */
import api from './api.js'

function mapCart(dto) {
  return {
    items: (dto.items ?? []).map((i) => ({
      id:           i.id,
      variantId:    i.variantId,
      productId:    i.productId,
      productName:  i.productName,
      variantLabel: i.variantLabel ?? null,
      designId:     i.designId ?? null,
      designName:   i.designName ?? null,
      imageUrl:     i.imageUrl ?? null,
      unitPrice:    i.unitPrice,
      quantity:     i.quantity,
      lineTotal:    i.lineTotal ?? (i.unitPrice != null ? i.unitPrice * i.quantity : null),
      available:    i.available !== false,
    })),
    subtotal: dto.subtotal ?? null,
    shipping:  dto.shipping ?? null,
    tax:       dto.tax ?? null,
    total:     dto.total ?? null,
    currency:  dto.currency ?? 'INR',
    itemCount: dto.itemCount ?? (dto.items ?? []).reduce((n, i) => n + i.quantity, 0),
  }
}

export const cartService = {
  async get() {
    const { data } = await api.get('/cart')
    return mapCart(data.data)
  },

  async addItem({ variantId, designId, quantity = 1 }) {
    const body = { variantId, quantity }
    if (designId != null) body.designId = designId
    const { data } = await api.post('/cart/items', body)
    return mapCart(data.data)
  },

  async updateQuantity(itemId, quantity) {
    const { data } = await api.patch(`/cart/items/${itemId}`, { quantity })
    return mapCart(data.data)
  },

  async removeItem(itemId) {
    const { data } = await api.delete(`/cart/items/${itemId}`)
    return mapCart(data.data)
  },

  async clear() {
    const { data } = await api.delete('/cart')
    return mapCart(data.data)
  },
}
