import api from './api';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapPage(page = {}) {
  return {
    content: page.content ?? page.items ?? [],
    number: page.page ?? page.number ?? 0,
    totalPages: page.totalPages ?? 0,
    totalElements: page.totalElements ?? 0,
  };
}

function mapOrder(order) {
  return {
    ...order,
    paymentStatus: order.paymentStatus ?? null,
    items: order.items ?? [],
  };
}

function mapProduct(product) {
  return {
    ...product,
    imageUrl: product.thumbnailUrl ?? product.imageUrl ?? '',
    active: product.status === 'PUBLISHED',
  };
}

function mapVariant(variant) {
  return {
    ...variant,
    price: variant.effectivePrice ?? variant.priceOverride ?? null,
    stock: variant.stockQuantity ?? 0,
  };
}

function mapCategory(category) {
  return {
    ...category,
    active: category.active !== false,
  };
}

function toProductRequest(product) {
  return {
    name: product.name,
    sku: product.sku,
    description: product.description || null,
    basePrice: Number(product.basePrice),
    currency: 'INR',
    categoryId: product.categoryId ? Number(product.categoryId) : null,
    thumbnailUrl: product.imageUrl || null,
    customizable: Boolean(product.customizable),
  };
}

function toCategoryRequest(category) {
  return {
    name: category.name,
    slug: category.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
    description: category.description || null,
    imageUrl: category.imageUrl || null,
  };
}

export async function fetchDashboardMetrics({ signal } = {}) {
  const { data } = await api.get('/admin/dashboard', { signal });
  return unwrap({ data });
}

export async function fetchPlatformAnalytics({ days = 30, signal } = {}) {
  const { data } = await api.get('/admin/analytics', { params: { days }, signal });
  return unwrap({ data });
}

export async function fetchAdminBrands({ status, search, page = 0, size = 50, signal } = {}) {
  const params = { page, size };
  if (status) params.status = status;
  if (search) params.search = search;
  const { data } = await api.get('/admin/brands', { params, signal });
  return mapPage(unwrap({ data }));
}

export async function fetchBrandHistory(brandId) {
  const { data } = await api.get(`/admin/brands/${brandId}/history`);
  return unwrap({ data }) ?? [];
}

export async function approveBrand(brandId) {
  const { data } = await api.post(`/admin/brands/${brandId}/approve`);
  return unwrap({ data });
}

export async function rejectBrand(brandId, reason) {
  const { data } = await api.post(`/admin/brands/${brandId}/reject`, { reason });
  return unwrap({ data });
}

export async function suspendBrand(brandId, reason) {
  const { data } = await api.post(`/admin/brands/${brandId}/suspend`, { reason });
  return unwrap({ data });
}

export async function reactivateBrand(brandId) {
  const { data } = await api.post(`/admin/brands/${brandId}/reactivate`);
  return unwrap({ data });
}

export async function fetchAdminProducts({ status, page = 0, size = 50, signal } = {}) {
  const params = { page, size };
  if (status) params.status = status;
  const { data } = await api.get('/admin/products', { params, signal });
  return mapPage(unwrap({ data }));
}

export async function approveProduct(productId) {
  const { data } = await api.post(`/admin/products/${productId}/approve`);
  return unwrap({ data });
}

export async function rejectProduct(productId, reason) {
  const { data } = await api.post(`/admin/products/${productId}/reject`, { reason });
  return unwrap({ data });
}

export async function suspendProduct(productId, reason) {
  const { data } = await api.post(`/admin/products/${productId}/suspend`, { reason });
  return unwrap({ data });
}

export async function restoreProduct(productId) {
  const { data } = await api.post(`/admin/products/${productId}/restore`);
  return unwrap({ data });
}

export async function unpublishProduct(productId) {
  const { data } = await api.post(`/admin/products/${productId}/unpublish`);
  return unwrap({ data });
}

export async function publishProduct(productId) {
  const { data } = await api.post(`/products/${productId}/publish`);
  return unwrap({ data });
}

export async function fetchAdminPayments({ status, page = 0, size = 50, signal } = {}) {
  const params = { page, size };
  if (status) params.status = status;
  const { data } = await api.get('/admin/payments', { params, signal });
  return mapPage(unwrap({ data }));
}

export async function fetchAdminReports({ status, page = 0, size = 50, signal } = {}) {
  const params = { page, size };
  if (status) params.status = status;
  const { data } = await api.get('/admin/reports', { params, signal });
  return mapPage(unwrap({ data }));
}

export async function resolveAdminReport(reportId, status, resolutionNote) {
  const { data } = await api.patch(`/admin/reports/${reportId}`, { status, resolutionNote });
  return unwrap({ data });
}

export async function fetchAdminReviews({ rating, search, page = 0, size = 20, signal } = {}) {
  const params = { page, size };
  if (rating) params.rating = rating;
  if (search) params.search = search;
  const { data } = await api.get('/admin/reviews', { params, signal });
  return mapPage(unwrap({ data }));
}

export async function removeAdminReview(reviewId) {
  await api.delete(`/admin/reviews/${reviewId}`);
}

export async function fetchAdminCommunityDesign(designId, { signal } = {}) {
  const { data } = await api.get(`/admin/community/designs/${designId}`, { signal });
  return unwrap({ data });
}

export async function archiveAdminCommunityDesign(designId) {
  const { data } = await api.post(`/admin/community/designs/${designId}/archive`);
  return unwrap({ data });
}

export async function fetchPlatformSettings({ signal } = {}) {
  const { data } = await api.get('/admin/settings', { signal });
  return unwrap({ data }) ?? [];
}

export async function updatePlatformSetting(key, value, description) {
  const { data } = await api.put(`/admin/settings/${encodeURIComponent(key)}`, { value, description });
  return unwrap({ data });
}

export async function fetchAuditLogs({ page = 0, size = 20, signal } = {}) {
  const { data } = await api.get('/admin/audit-logs', { params: { page, size }, signal });
  return mapPage(unwrap({ data }));
}

export async function fetchAdminProductVariants(productId, { signal } = {}) {
  const { data } = await api.get(`/admin/products/${productId}`, { signal });
  const product = unwrap({ data });
  return (product?.variants ?? []).map(mapVariant);
}

async function getOrdersPage({ status, page = 0, size = 100, signal } = {}) {
  const params = { page, size };
  if (status) params.status = status;
  const { data } = await api.get('/admin/orders', { params, signal });
  return mapPage(unwrap({ data }));
}

async function getProductsPage(signal) {
  const { data } = await api.get('/admin/products', {
    params: { page: 0, size: 100 },
    signal,
  });
  return mapPage(unwrap({ data }));
}

export async function fetchDashboardSummary({ signal } = {}) {
  const statuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
  const [usersResponse, productsPage, categories, ordersPage, ...statusPages] = await Promise.all([
    api.get('/admin/users', { params: { page: 0, size: 1 }, signal }),
    getProductsPage(signal),
    api.get('/categories', { signal }),
    getOrdersPage({ page: 0, size: 5, signal }),
    ...statuses.map((status) => getOrdersPage({ status, page: 0, size: 1, signal })),
  ]);
  const usersPage = mapPage(unwrap(usersResponse));
  const categoryList = unwrap(categories) ?? [];
  const counts = Object.fromEntries(
    statuses.map((status, index) => [status.toLowerCase(), statusPages[index].totalElements]),
  );

  return {
    totalUsers: usersPage.totalElements,
    totalProducts: productsPage.totalElements,
    totalCategories: categoryList.length,
    totalOrders: statuses.reduce((total, status) => total + counts[status.toLowerCase()], 0),
    pendingOrders: counts.pending,
    confirmedOrders: counts.confirmed,
    processingOrders: counts.processing,
    shippedOrders: counts.shipped,
    deliveredOrders: counts.delivered,
    cancelledOrders: counts.cancelled,
    recentOrders: ordersPage.content.map(mapOrder),
  };
}

export async function fetchAdminUsers({ page = 0, size = 10, signal } = {}) {
  const { data } = await api.get('/admin/users', { params: { page, size }, signal });
  const result = mapPage(unwrap({ data }));
  return {
    ...result,
    content: result.content.map((user) => ({
      ...user,
      name: user.displayName,
      username: '',
    })),
  };
}

export async function fetchAdminOrders({ status, signal } = {}) {
  const page = await getOrdersPage({ status, signal });
  return page.content.map(mapOrder);
}

export async function updateOrderStatus(orderId, status) {
  const { data } = await api.patch(`/admin/orders/${orderId}/status`, { status });
  return mapOrder(unwrap({ data }));
}

export async function fetchAllProducts({ signal } = {}) {
  const page = await getProductsPage(signal);
  return page.content.map(mapProduct);
}

export async function createProduct(product) {
  const { data } = await api.post('/products', toProductRequest(product));
  return mapProduct(unwrap({ data }));
}

export async function updateProduct(productId, product) {
  const { data } = await api.put(`/products/${productId}`, toProductRequest(product));
  return mapProduct(unwrap({ data }));
}

export async function deactivateProduct(productId) {
  const { data } = await api.post(`/admin/products/${productId}/unpublish`);
  return unwrap({ data });
}

export async function fetchProductVariants(productId, { signal } = {}) {
  return fetchAdminProductVariants(productId, { signal });
}

export async function createProductVariant(productId, variant) {
  const { data } = await api.post(`/products/${productId}/variants`, {
    sku: variant.sku,
    size: variant.size || null,
    color: variant.color || null,
    fit: variant.fit || null,
    sleeveType: variant.sleeveType || null,
    priceOverride: variant.price ? Number(variant.price) : null,
    stockQuantity: Number(variant.stock),
    imageUrl: variant.imageUrl || null,
  });
  return mapVariant(unwrap({ data }));
}

export async function updateProductVariant(productId, variantId, variant) {
  const { data } = await api.patch(
    `/products/${productId}/variants/${variantId}/stock`,
    null,
    { params: { quantity: Number(variant.stock) } },
  );
  return mapVariant(unwrap({ data }));
}

export async function fetchAllCategories({ signal } = {}) {
  const { data } = await api.get('/categories', { signal });
  return (unwrap({ data }) ?? []).map(mapCategory);
}

export async function createCategory(category) {
  const { data } = await api.post('/categories', toCategoryRequest(category));
  return mapCategory(unwrap({ data }));
}

export async function updateCategory(categoryId, category) {
  const { data } = await api.put(`/categories/${categoryId}`, toCategoryRequest(category));
  return mapCategory(unwrap({ data }));
}

export async function deactivateCategory(categoryId) {
  const { data } = await api.delete(`/categories/${categoryId}`);
  return unwrap({ data });
}
