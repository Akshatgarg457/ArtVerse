/**
 * Auth service.
 * Endpoints:  POST /auth/register
 *             POST /auth/login
 *             POST /auth/logout
 *             POST /auth/change-password
 *
 * On success, login/register persist the JWT and user info to localStorage
 * via the helpers in api.js and return the AuthResponse.user object.
 */
import api, { clearToken, setToken, setUser } from './api.js'

function storeAuth(authResponse) {
  setToken(authResponse.accessToken)
  setUser({
    id:          authResponse.user.id,
    email:       authResponse.user.email,
    name:        authResponse.user.displayName,
    role:        authResponse.user.role,
    status:      authResponse.user.status,
  })
  return authResponse.user
}

export const authService = {
  /**
   * Register a new account.
   * role defaults to CUSTOMER; BRAND can be passed explicitly.
   */
  async register({ displayName, email, password, role = 'CUSTOMER' }) {
    const { data } = await api.post('/auth/register', { displayName, email, password, role })
    return storeAuth(data.data)
  },

  async login({ email, password }) {
    const { data } = await api.post('/auth/login', { email, password })
    return storeAuth(data.data)
  },

  async logout() {
    try { await api.post('/auth/logout') } catch { /* server-side is no-op for stateless JWT */ }
    clearToken()
  },

  async changePassword({ currentPassword, newPassword }) {
    await api.post('/auth/change-password', { currentPassword, newPassword })
  },
}
