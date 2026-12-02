/**
 * Community service.
 *
 * GET  /community/feed                          recent feed (public)
 * GET  /community/feed/popular                  popular feed (public)
 * GET  /community/feed/product/{productId}      product feed (public)
 *
 * POST /community/designs/{designId}/like       toggle like (auth)
 * GET  /community/designs/{designId}/like       like status (auth)
 *
 * GET  /community/designs/{designId}/comments   list comments (public)
 * POST /community/designs/{designId}/comments   add comment (auth)
 * PUT  /community/designs/{designId}/comments/{commentId}  edit (auth)
 * DELETE /community/designs/{designId}/comments/{commentId} delete (auth)
 */
import api from './api.js'

function mapFeedItem(item) {
  return {
    id:            item.designId ?? item.id,
    designId:      item.designId ?? item.id,
    name:          item.designName ?? item.name,
    ownerName:     item.ownerDisplayName ?? item.ownerName,
    ownerId:       item.ownerId,
    frontPreviewUrl: item.frontPreviewUrl ?? null,
    backPreviewUrl:  item.backPreviewUrl ?? null,
    productName:   item.productName ?? null,
    likeCount:     item.likeCount ?? 0,
    commentCount:  item.commentCount ?? 0,
    remixCount:    item.remixCount ?? 0,
    publishedAt:   item.publishedAt ?? item.createdAt,
  }
}

function mapPage(data, mapper) {
  const page = data.data
  return {
    items:         (page.content ?? page.items ?? []).map(mapper),
    totalElements: page.totalElements ?? 0,
    totalPages:    page.totalPages ?? 1,
  }
}

export const communityService = {
  async feed(opts = {}) {
    const { data } = await api.get('/community/feed', {
      params: { page: opts.page ?? 0, size: opts.size ?? 20 },
    })
    return mapPage({ data: data.data }, mapFeedItem)
  },

  async popularFeed(opts = {}) {
    const { data } = await api.get('/community/feed/popular', {
      params: { page: opts.page ?? 0, size: opts.size ?? 20 },
    })
    return mapPage({ data: data.data }, mapFeedItem)
  },

  async feedByProduct(productId, opts = {}) {
    const { data } = await api.get(`/community/feed/product/${productId}`, {
      params: { page: opts.page ?? 0, size: opts.size ?? 20 },
    })
    return mapPage({ data: data.data }, mapFeedItem)
  },

  async toggleLike(designId) {
    const { data } = await api.post(`/community/designs/${designId}/like`)
    return data.data  // { designId, liked, likeCount }
  },

  async getLikeStatus(designId) {
    const { data } = await api.get(`/community/designs/${designId}/like`)
    return data.data
  },

  async getComments(designId, opts = {}) {
    const { data } = await api.get(`/community/designs/${designId}/comments`, {
      params: { page: opts.page ?? 0, size: opts.size ?? 20 },
    })
    return mapPage({ data: data.data }, (c) => ({
      id:        c.id,
      authorId:  c.authorId,
      authorName: c.authorDisplayName ?? c.authorName,
      content:   c.content,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }))
  },

  async addComment(designId, content) {
    const { data } = await api.post(`/community/designs/${designId}/comments`, { content })
    return data.data
  },

  async updateComment(designId, commentId, content) {
    const { data } = await api.put(`/community/designs/${designId}/comments/${commentId}`, { content })
    return data.data
  },

  async deleteComment(designId, commentId) {
    await api.delete(`/community/designs/${designId}/comments/${commentId}`)
  },
}
