import api from './api';

const unwrap = response => response.data?.data ?? response.data;

export async function expressDesignInterest(designId, message) {
  return unwrap(await api.post(`/design-interests/designs/${designId}`, { message }));
}

export async function fetchMyDesignInterests({ signal } = {}) {
  return unwrap(await api.get('/design-interests/mine', { signal }));
}

export async function fetchBrandDesignInterests({ signal } = {}) {
  return unwrap(await api.get('/design-interests/brand', { signal }));
}

export async function proposeDesignTerms(interestId, licenseType, askingPrice) {
  return unwrap(await api.post(`/design-interests/${interestId}/terms`, { licenseType, askingPrice }));
}

export async function declineDesignInterest(interestId) {
  return unwrap(await api.post(`/design-interests/${interestId}/decline`));
}
