export function getRedirectTarget(from, fallback = '/') {
  if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')) {
    return from;
  }
  return fallback;
}

export function getLandingRoute(role) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'BRAND') return '/brand';
  return '/';
}
