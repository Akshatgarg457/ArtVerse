import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { CartContext } from './CartContext';
import { fetchCart } from '../services/cart';

function countItems(cart) {
  if (!cart || !Array.isArray(cart.items)) return 0;
  return cart.items.reduce((total, item) => {
    const quantity = Number(item?.quantity);
    return total + (Number.isInteger(quantity) && quantity > 0 ? quantity : 0);
  }, 0);
}

function CartProvider({ children }) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const [cart, setCart] = useState(null);
  const [cartUserId, setCartUserId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const ready = isAuthenticated && !isInitializing;

  useEffect(() => {
    if (!ready) {
      return undefined;
    }

    const controller = new AbortController();

    fetchCart({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setCart(data);
          setCartUserId(user.id);
        }
      })
      .catch(() => {
        // The badge never drives session handling; screens the user interacts
        // with surface their own 401s.
        if (!controller.signal.aborted) {
          setCart(null);
          setCartUserId(user.id);
        }
      });

    return () => controller.abort();
  }, [ready, reloadKey, user?.id]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const visibleCart = cart && cartUserId === user?.id ? cart : null;

  const value = useMemo(
    () => ({
      cart: ready ? visibleCart : null,
      itemCount: ready ? countItems(visibleCart) : 0,
      setCart: (nextCart) => {
        setCart(nextCart);
        setCartUserId(nextCart ? user?.id ?? null : null);
      },
      refresh,
    }),
    [ready, visibleCart, refresh, user?.id],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export default CartProvider;
