const TOKEN_KEY = 'pv.token';
const LEGACY_TOKEN_KEY = 'custommarket.auth.token';

export function getStoredToken() {
  const token = window.localStorage.getItem(TOKEN_KEY);
  if (token) return token;

  const legacyToken = window.localStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacyToken) {
    window.localStorage.setItem(TOKEN_KEY, legacyToken);
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
  return legacyToken;
}

export function storeToken(token) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(LEGACY_TOKEN_KEY);
}
