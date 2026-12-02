/**
 * Admin service (ADMIN role required for all endpoints).
 *
 * GET   /admin/users                  list users
 * GET   /admin/users/{id}             single user
 * PATCH /admin/users/{id}/status      update status
 * GET   /admin/orders                 list all orders
 * PATCH /admin/orders/{id}/status     update order status
 */
import api from './api.js'

export const adminService = {
  async getUsers(opts = {}) {
    const { data } = await api.get('/admin/users', {
      params: { page: opts.page ?? 0, size: opts.size ?? 20 },
    })
    const page = data.data
    return {
      items:         page.content ?? page.items ?? [],
      totalElements: page.totalElements ?? 0,
    }
  },

  async getUser(userId) {
    const { data } = await api.get(`/admin/users/${userId}`)
    return data.data
  },

  async updateUserStatus(userId, status) {
    const { data } = await api.patch(`/admin/users/${userId}/status`, { status })
    return data.data
  },

  async getOrders(opts = {}) {
    const params = { page: opts.page ?? 0, size: opts.size ?? 20 }
    if (opts.status) params.status = opts.status
    const { data } = await api.get('/admin/orders', { params })
    const page = data.data
    return {
      items:         page.content ?? page.items ?? [],
      totalElements: page.totalElements ?? 0,
    }
  },

  async updateOrderStatus(orderId, status, note = '') {
    const { data } = await api.patch(`/admin/orders/${orderId}/status`, { status, note })
    return data.data
  },

  /**
   * The backend does not expose a /admin/stats endpoint, so we derive basic
   * statistics from the users and orders listing calls.
   */
  async stats() {
    const [users, orders] = await Promise.all([
      this.getUsers({ size: 1 }),
      this.getOrders({ size: 1 }),
    ])
    return {
      totalUsers:  users.totalElements,
      totalOrders: orders.totalElements,
    }
  },
}
