import api from '../services/api';

export function resolvePreviewUrl(value) {
  if (!value || !value.startsWith('/api/v1/')) return value ?? null;
  try {
    return new URL(value, new URL(api.defaults.baseURL).origin).href;
  } catch {
    return value;
  }
}
