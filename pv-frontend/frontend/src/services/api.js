/**
 * Axios instance pre-configured for the ProductVerse backend.
 * - Reads VITE_API_BASE_URL from the environment (falls back to /api/v1 so
 *   the Vite dev-server proxy works without any .env file).
 * - Attaches the stored JWT Bearer token to every request.
 * - On 401 it clears auth storage and dispatches a "pv:auth:expired" event
 *   so AuthProvider can react without a circular import.
 * - On 403 it dispatches "pv:auth:forbidden".
 * - Normalises backend validation error arrays into a human-readable string.
 */
import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

export const TOKEN_KEY = 'pv.token'
export const USER_KEY  = 'pv.user'

// ── Token helpers ──────────────────────────────────────────────────────────

export function getToken()    { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } }
export function setToken(t)   { try { localStorage.setItem(TOKEN_KEY, t) } catch { /* localStorage may be unavailable */ } }
export function clearToken()  { try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY) } catch { /* localStorage may be unavailable */ } }
export function setUser(u)    { try { localStorage.setItem(USER_KEY, JSON.stringify(u)) } catch { /* localStorage may be unavailable */ } }
export function getUser()     { try { const v = localStorage.getItem(USER_KEY); return v ? JSON.parse(v) : null } catch { return null } }

// ── Axios instance ─────────────────────────────────────────────────────────

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20_000,
})

// Attach JWT on every request.
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers['Authorization'] = `Bearer ${token}`
  return config
})

// Response normalisation.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status

    if (status === 401) {
      clearToken()
      window.dispatchEvent(new CustomEvent('pv:auth:expired'))
    }

    if (status === 403) {
      window.dispatchEvent(new CustomEvent('pv:auth:forbidden'))
    }

    // Build a human-readable message from the backend ApiResponse.
    const data = err.response?.data
    if (data) {
      // Backend returns { success, message, data } or { errors: [...] }
      if (typeof data.message === 'string' && data.message) {
        err.userMessage = data.message
      } else if (Array.isArray(data.errors)) {
        err.userMessage = data.errors.map((e) => e.message ?? e).join('; ')
      }
    }

    if (!err.userMessage) {
      if (!err.response) err.userMessage = 'Network error — is the server running?'
      else err.userMessage = `Server error (${status})`
    }

    return Promise.reject(err)
  },
)

export default api
