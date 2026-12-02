/**
 * AuthProvider
 *
 * Token strategy:
 *   - JWT is stored in localStorage under TOKEN_KEY.
 *   - On mount the stored user info is loaded immediately (no server round-trip)
 *     so the UI knows the role without waiting for a fetch.
 *   - The Axios interceptor dispatches "pv:auth:expired" on 401; this provider
 *     listens and clears state, then redirects to /login.
 *   - ADMIN credentials are never hardcoded here.  The only way to gain the
 *     ADMIN role is by having an admin set it in the database directly (see
 *     DATABASE.md) or through Flyway seed data.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from './contexts.js'
import { authService } from '../services/authService.js'
import { getUser } from '../services/api.js'

export default function AuthProvider({ children }) {
  const [user, setUser]       = useState(getUser)
  const [loading, setLoading] = useState(false)
  const navigate              = useNavigate()
  const navigateRef           = useRef(navigate)
  navigateRef.current         = navigate

  // Listen for token expiry events from the Axios interceptor.
  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      navigateRef.current('/login', { state: { expired: true } })
    }
    window.addEventListener('pv:auth:expired', onExpired)
    return () => window.removeEventListener('pv:auth:expired', onExpired)
  }, [])

  const register = useCallback(async (fields) => {
    setLoading(true)
    try {
      const u = await authService.register(fields)
      setUser({ id: u.id, email: u.email, name: u.displayName, role: u.role, status: u.status })
    } finally {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async ({ email, password }) => {
    setLoading(true)
    try {
      const u = await authService.login({ email, password })
      setUser({ id: u.id, email: u.email, name: u.displayName, role: u.role, status: u.status })
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: user !== null,
    isAdmin:         user?.role === 'ADMIN',
    isBrand:         user?.role === 'BRAND' || user?.role === 'ADMIN',
    register,
    login,
    logout,
  }), [user, loading, register, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
