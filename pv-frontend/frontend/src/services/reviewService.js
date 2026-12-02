/**
 * Review service.
 *
 * GET  /products/{productId}/reviews         list
 * GET  /products/{productId}/reviews/summary rating summary
 * POST /products/{productId}/reviews         create (auth)
 * PUT  /products/{productId}/reviews/my      update own review (auth)
 * DELETE /products/{productId}/reviews/{id}  delete (auth/admin)
 */
import api from './api.js'

export const reviewService = {
  async list(productId, opts = {}) {
    const { data } = await api.get(`/products/${productId}/reviews`, {
      params: { page: opts.page ?? 0, size: opts.size ?? 10 },
    })
    const page = data.data
    return {
      items:         (page.content ?? page.items ?? []),
      totalElements: page.totalElements ?? 0,
    }
  },

  async getSummary(productId) {
    const { data } = await api.get(`/products/${productId}/reviews/summary`)
    return data.data  // { averageRating, totalReviews, distribution }
  },

  async create(productId, { rating, title, content }) {
    const { data } = await api.post(`/products/${productId}/reviews`, { rating, title, content })
    return data.data
  },

  async update(productId, { rating, title, content }) {
    const { data } = await api.put(`/products/${productId}/reviews/my`, { rating, title, content })
    return data.data
  },

  async delete(productId, reviewId) {
    await api.delete(`/products/${productId}/reviews/${reviewId}`)
  },
}
