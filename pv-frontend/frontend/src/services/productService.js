/**
 * Product service.
 *
 * GET  /products                       search / browse (public)
 * GET  /products/{id}                  product details (public)
 * GET  /products/slug/{slug}           by slug (public)
 * GET  /products/{id}/variants         variants (public)
 * GET  /categories                     root categories (public)
 *
 * POST /products                       create (BRAND | ADMIN)
 * PUT  /products/{id}                  update (BRAND | ADMIN)
 * POST /products/{id}/publish          publish (BRAND | ADMIN)
 * POST /products/{id}/variants         add variant (BRAND | ADMIN)
 */
import api from './api.js'

function mapVariant(v) {
  return {
    id:        v.id,
    label:     [v.size, v.color, v.fit, v.sleeveType].filter(Boolean).join(' / ') || `Variant ${v.id}`,
    size:      v.size,
    color:     v.color,
    fit:       v.fit,
    sleeveType: v.sleeveType,
    price:     v.price ?? v.priceOverride ?? null,
    stock:     v.stockQuantity,
    available: v.available !== false && (v.stockQuantity ?? 1) > 0,
    imageUrl:  v.imageUrl ?? null,
    sku:       v.sku,
  }
}

function mapProduct(p) {
  return {
    id:            p.id,
    name:          p.name,
    slug:          p.slug,
    sku:           p.sku,
    description:   p.description ?? null,
    price:         p.basePrice,
    currency:      p.currency ?? 'INR',
    category:      p.categorySlug ?? p.category ?? null,
    categoryId:    p.categoryId ?? null,
    categoryLabel: p.categoryName ?? null,
    brandId:       p.brandId ?? null,
    imageUrl:      p.thumbnailUrl ?? null,
    images:        p.images?.map((i) => i.url ?? i) ?? (p.thumbnailUrl ? [p.thumbnailUrl] : []),
    available:     p.status === 'ACTIVE',
    customizable:  p.customizable ?? false,
    // supported design options from the backend
    supportedOptions: {
      fits:        p.supportedFits        ? JSON.parse(p.supportedFits)        : [],
      colors:      p.supportedColors      ? JSON.parse(p.supportedColors)      : [],
      sleeveTyes:  p.supportedSleeveTypes ? JSON.parse(p.supportedSleeveTypes) : [],
    },
    variants: (p.variants ?? []).map(mapVariant),
    createdAt: p.createdAt,
  }
}

export const productService = {
  /**
   * List / search products.
   * @param {{ search?, categoryId?, brandId?, minPrice?, maxPrice?,
   *           page?, size?, sort?, sortDir?, category? }} opts
   */
  async list(opts = {}) {
    const params = {}
    if (opts.search)     params.search    = opts.search
    if (opts.categoryId) params.categoryId = opts.categoryId
    if (opts.category)   params.categoryId = opts.category   // alias used by studio
    if (opts.brandId)    params.brandId   = opts.brandId
    if (opts.minPrice != null) params.minPrice = opts.minPrice
    if (opts.maxPrice != null) params.maxPrice = opts.maxPrice
    params.page    = opts.page ?? 0
    params.size    = opts.size ?? 20
    params.sortBy  = opts.sortBy ?? (opts.sort === 'newest' ? 'createdAt' : (opts.sort ?? 'createdAt'))
    params.sortDir = opts.sortDir ?? 'desc'

    const { data } = await api.get('/products', { params })
    const page = data.data
    return {
      items:         (page.content ?? page.items ?? []).map(mapProduct),
      totalElements: page.totalElements ?? 0,
      totalPages:    page.totalPages ?? 1,
      page:          page.number ?? page.page ?? 0,
    }
  },

  async get(id) {
    const { data } = await api.get(`/products/${id}`)
    return mapProduct(data.data)
  },

  async getBySlug(slug) {
    const { data } = await api.get(`/products/slug/${slug}`)
    return mapProduct(data.data)
  },

  async getVariants(productId) {
    const { data } = await api.get(`/products/${productId}/variants`)
    return (data.data ?? []).map(mapVariant)
  },

  async getCategories() {
    const { data } = await api.get('/categories')
    return data.data ?? []
  },

  // Brand / Admin mutations ──────────────────────────────────────────────────

  async create(body) {
    const { data } = await api.post('/products', body)
    return mapProduct(data.data)
  },

  async update(id, body) {
    const { data } = await api.put(`/products/${id}`, body)
    return mapProduct(data.data)
  },

  async publish(id) {
    const { data } = await api.post(`/products/${id}/publish`)
    return mapProduct(data.data)
  },

  async addVariant(productId, body) {
    const { data } = await api.post(`/products/${productId}/variants`, body)
    return mapVariant(data.data)
  },
}
