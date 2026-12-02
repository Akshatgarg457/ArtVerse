/**
 * Design service.
 *
 * POST /designs                create
 * GET  /designs/my             my designs (paginated)
 * GET  /designs/{id}           get single (owner/admin or public)
 * PUT  /designs/{id}           update
 * POST /designs/{id}/publish   publish to community
 * DELETE /designs/{id}         archive
 * POST /designs/{id}/duplicate duplicate
 * POST /designs/{id}/remix     remix a community design
 *
 * AI:
 * POST /ai/generate            generate artwork
 */
import api from './api.js'

function mapDesign(d) {
  return {
    id:               d.id,
    ownerId:          d.ownerId,
    ownerName:        d.ownerDisplayName,
    name:             d.name,
    description:      d.description ?? null,
    productId:        d.productId ?? null,
    productName:      d.productName ?? null,
    variantId:        d.variantId ?? null,
    selectedColor:    d.selectedColor ?? null,
    selectedSize:     d.selectedSize ?? null,
    selectedFit:      d.selectedFit ?? null,
    selectedSleeveType: d.selectedSleeveType ?? null,
    frontArtworkJson: d.frontArtworkJson ?? null,
    backArtworkJson:  d.backArtworkJson ?? null,
    editorStateJson:  d.editorStateJson ?? null,
    frontPreviewUrl:  d.frontPreviewUrl ?? null,
    backPreviewUrl:   d.backPreviewUrl ?? null,
    status:           d.status,
    originalDesignId: d.originalDesignId ?? null,
    remixCount:       d.remixCount ?? 0,
    createdAt:        d.createdAt,
    updatedAt:        d.updatedAt,
  }
}

export const designService = {
  async create(payload) {
    const { data } = await api.post('/designs', payload)
    return mapDesign(data.data)
  },

  async list(opts = {}) {
    const { data } = await api.get('/designs/my', {
      params: { page: opts.page ?? 0, size: opts.size ?? 20 },
    })
    const page = data.data
    return {
      items:         (page.content ?? page.items ?? []).map(mapDesign),
      totalElements: page.totalElements ?? 0,
      totalPages:    page.totalPages ?? 1,
    }
  },

  async get(id) {
    const { data } = await api.get(`/designs/${id}`)
    return mapDesign(data.data)
  },

  async update(id, payload) {
    const { data } = await api.put(`/designs/${id}`, payload)
    return mapDesign(data.data)
  },

  async publish(id) {
    const { data } = await api.post(`/designs/${id}/publish`)
    return mapDesign(data.data)
  },

  async delete(id) {
    await api.delete(`/designs/${id}`)
  },

  async duplicate(id) {
    const { data } = await api.post(`/designs/${id}/duplicate`)
    return mapDesign(data.data)
  },

  async remix(id, payload) {
    const { data } = await api.post(`/designs/${id}/remix`, payload)
    return mapDesign(data.data)
  },

  // AI design generation ───────────────────────────────────────────────────
  async aiGenerate({ prompt, productId, style }) {
    const { data } = await api.post('/ai/generate', { prompt, productId, style })
    return data.data  // { imageUrl, prompt, provider }
  },
}
