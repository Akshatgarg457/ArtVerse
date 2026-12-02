import api from './api';

export async function fetchProductVoteCount(productId, { signal } = {}) {
  const { data } = await api.get(`/api/products/${productId}/votes/count`, { signal });
  return data;
}

export async function addProductVote(productId) {
  const { data } = await api.post(`/api/products/${productId}/votes`);
  return data;
}

export async function removeProductVote(productId) {
  await api.delete(`/api/products/${productId}/votes`);
}

export async function fetchTopVotedProducts({ signal } = {}) {
  const { data } = await api.get('/api/marketplace/products/top', { signal });
  return data;
}
