import api from './api';
import { mapFeedItem } from './community';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapPage(page = {}) {
  return {
    content: page.content ?? [],
    number: page.page ?? page.number ?? 0,
    totalPages: page.totalPages ?? 0,
    totalElements: page.totalElements ?? 0,
  };
}

// ── Profile ──────────────────────────────────────────────────────────

export async function fetchBrandProfile({ signal } = {}) {
  const { data } = await api.get('/brand/profile', { signal });
  return unwrap({ data });
}

export async function updateBrandProfile(payload) {
  const { data } = await api.put('/brand/profile', payload);
  return unwrap({ data });
}

export async function resubmitBrandApplication() {
  const { data } = await api.post('/brand/profile/resubmit');
  return unwrap({ data });
}

export async function fetchNotificationPreferences({ signal } = {}) {
  const { data } = await api.get('/brand/settings/notifications', { signal });
  return unwrap({ data });
}

export async function updateNotificationPreferences(payload) {
  const { data } = await api.put('/brand/settings/notifications', payload);
  return unwrap({ data });
}

export async function registerBrand(payload) {
  const { data } = await api.post('/brands/register', payload);
  const auth = unwrap({ data });
  if (!auth?.accessToken || !auth.user) {
    throw new Error('The server returned an invalid registration response.');
  }
  return { token: auth.accessToken, user: auth.user };
}

// ── Dashboard ────────────────────────────────────────────────────────

export async function fetchBrandOverview({ signal } = {}) {
  const { data } = await api.get('/brand/overview', { signal });
  return unwrap({ data });
}

export async function fetchBrandAnalytics(range = '30d', { from, to, signal } = {}) {
  const params = { range };
  if (from) params.from = from;
  if (to) params.to = to;
  const { data } = await api.get('/brand/analytics', { params, signal });
  return unwrap({ data });
}

// ── Products ─────────────────────────────────────────────────────────

export async function fetchBrandProducts({ status, page = 0, size = 50, signal } = {}) {
  const params = { page, size };
  if (status) params.status = status;
  const { data } = await api.get('/brand/products', { params, signal });
  return mapPage(unwrap({ data }));
}

export async function fetchBrandProduct(productId, { signal } = {}) {
  const { data } = await api.get(`/brand/products/${productId}`, { signal });
  return unwrap({ data });
}

export async function createBrandProduct(payload) {
  const { data } = await api.post('/brand/products', payload);
  return unwrap({ data });
}

export async function updateBrandProduct(productId, payload) {
  const { data } = await api.put(`/brand/products/${productId}`, payload);
  return unwrap({ data });
}

export async function submitBrandProduct(productId) {
  const { data } = await api.post(`/brand/products/${productId}/submit`);
  return unwrap({ data });
}

export async function publishBrandProduct(productId) {
  const { data } = await api.post(`/brand/products/${productId}/publish`);
  return unwrap({ data });
}

export async function unpublishBrandProduct(productId) {
  const { data } = await api.post(`/brand/products/${productId}/unpublish`);
  return unwrap({ data });
}

export async function fetchBrandProductHistory(productId) {
  const { data } = await api.get(`/brand/products/${productId}/history`);
  return unwrap({ data }) ?? [];
}

export async function addBrandVariant(productId, variant) {
  const { data } = await api.post(`/brand/products/${productId}/variants`, variant);
  return unwrap({ data });
}

export async function updateBrandVariantStock(productId, variantId, quantity) {
  const { data } = await api.patch(`/brand/products/${productId}/variants/${variantId}/stock`, null, {
    params: { quantity },
  });
  return unwrap({ data });
}

export async function fetchBrandInventory({ signal } = {}) {
  const { data } = await api.get('/brand/inventory', { signal });
  return unwrap({ data }) ?? [];
}

// ── Orders ───────────────────────────────────────────────────────────

export async function fetchBrandOrders({ status, page = 0, size = 50, signal } = {}) {
  const params = { page, size };
  if (status) params.status = status;
  const { data } = await api.get('/brand/orders', { params, signal });
  return mapPage(unwrap({ data }));
}

export async function fetchBrandOrder(orderId, { signal } = {}) {
  const { data } = await api.get(`/brand/orders/${orderId}`, { signal });
  return unwrap({ data });
}

export async function updateBrandFulfilment(orderId, itemId, payload) {
  const { data } = await api.patch(`/brand/orders/${orderId}/items/${itemId}/fulfilment`, payload);
  return unwrap({ data });
}

// ── Reviews ──────────────────────────────────────────────────────────

export async function fetchBrandReviews({ productId, rating, page = 0, size = 20, signal } = {}) {
  const params = { page, size };
  if (productId) params.productId = productId;
  if (rating) params.rating = rating;
  const { data } = await api.get('/brand/reviews', { params, signal });
  return mapPage(unwrap({ data }));
}

export async function replyToBrandReview(reviewId, reply) {
  const { data } = await api.post(`/brand/reviews/${reviewId}/reply`, { reply });
  return unwrap({ data });
}

// ── Community ────────────────────────────────────────────────────────

function mapCommunityDetail(raw) {
  return {
    design: mapFeedItem(raw.design),
    likers: raw.likers ?? [],
    comments: raw.comments ?? [],
  };
}

export async function fetchBrandCommunitySummary({ signal } = {}) {
  const { data } = await api.get('/brand/community/summary', { signal });
  return unwrap({ data });
}

export async function fetchBrandCommunityDesigns({ page = 0, size = 24, signal } = {}) {
  const { data } = await api.get('/brand/community/designs', {
    params: { page, size },
    signal,
  });
  const result = mapPage(unwrap({ data }));
  return { ...result, content: result.content.map(mapFeedItem) };
}

export async function fetchBrandCommunityDesign(designId, { signal } = {}) {
  const { data } = await api.get(`/brand/community/designs/${designId}`, { signal });
  return mapCommunityDetail(unwrap({ data }));
}
