/**
 * CartProvider
 *
 * Keeps the cart state in sync with the backend.
 * - Fetches the cart whenever the user logs in.
 * - Resets to empty on logout / auth expiry.
 * - Exposes addItem, updateQuantity, removeItem, refresh helpers.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CartContext } from './contexts.js'
import { cartService } from '../services/cartService.js'
import { useAuth } from '../hooks/useAuth.js'

const EMPTY_CART = { items: [], subtotal: null, shipping: null, tax: null, total: null, currency: 'INR', itemCount: 0 }

export default function CartProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [cart,   setCart]   = useState(EMPTY_CART)
  const [status, setStatus] = useState('idle')  // idle | loading | ready | error
  const [error,  setError]  = useState(null)
  const loadingRef = useRef(false)

  const refresh = useCallback(async () => {
    if (loadingRef.current) return
    loadingRef.current = true
    setStatus('loading')
    try {
      const c = await cartService.get()
      setCart(c)
      setError(null)
      setStatus('ready')
    } catch (e) {
      setError(e.userMessage ?? 'Could not load cart.')
      setStatus('error')
    } finally {
      loadingRef.current = false
    }
  }, [])

  // Fetch cart when user authenticates; reset when they log out.
  useEffect(() => {
    if (isAuthenticated) {
      refresh()
    } else {
      setCart(EMPTY_CART)
      setStatus('idle')
    }
  }, [isAuthenticated, refresh])

  // Also reset on auth expiry.
  useEffect(() => {
    const onExpired = () => { setCart(EMPTY_CART); setStatus('idle') }
    window.addEventListener('pv:auth:expired', onExpired)
    return () => window.removeEventListener('pv:auth:expired', onExpired)
  }, [])

  const addItem = useCallback(async ({ variantId, designId, quantity = 1 }) => {
    try {
      const c = await cartService.addItem({ variantId, designId, quantity })
      setCart(c)
      return true
    } catch {
      return false
    }
  }, [])

  const updateQuantity = useCallback(async (itemId, quantity) => {
    try {
      const c = await cartService.updateQuantity(itemId, quantity)
      setCart(c)
    } catch { /* caller handles */ }
  }, [])

  const removeItem = useCallback(async (itemId) => {
    try {
      const c = await cartService.removeItem(itemId)
      setCart(c)
    } catch { /* caller handles */ }
  }, [])

  const clearCart = useCallback(async () => {
    try {
      const c = await cartService.clear()
      setCart(c)
    } catch { /* ignore */ }
  }, [])

  const value = useMemo(() => ({
    cart,
    status,
    error,
    count: cart.itemCount ?? cart.items.reduce((n, i) => n + i.quantity, 0),
    refresh,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  }), [cart, status, error, refresh, addItem, updateQuantity, removeItem, clearCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
