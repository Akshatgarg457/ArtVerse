import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';
import { fetchCurrentUser, loginRequest, registerRequest } from '../services/auth';
import { clearStoredToken, getStoredToken, storeToken } from '../services/tokenStorage';

function toSessionUser(auth) {
  return {
    id: auth.id,
    name: auth.name,
    username: auth.username,
    email: auth.email,
    role: auth.role,
    profileImage: auth.profileImage,
  };
}

// The JWT carries the role claim, so routing can decide before /me resolves.
function roleFromToken(token) {
  if (!token) return null;
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [tokenRole, setTokenRole] = useState(() => roleFromToken(getStoredToken()));
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()));

  useEffect(() => {
    if (!getStoredToken()) {
      return undefined;
    }

    let cancelled = false;

    fetchCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setTokenRole(currentUser.role || null);
          setUser(currentUser);
        }
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        // A rejected token is discarded; a transient network failure keeps it so the next
        // refresh can retry instead of silently ending the session for good.
        if (error.response?.status === 401) {
          clearStoredToken();
          setTokenRole(null);
        }
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) {
          setIsInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async ({ emailOrUsername, password }) => {
    const auth = await loginRequest({ emailOrUsername, password });
    storeToken(auth.token);
    const sessionUser = toSessionUser(auth);
    setTokenRole(sessionUser.role);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const register = useCallback(
    async (payload) => {
      const auth = await registerRequest(payload);
      storeToken(auth.token);
      const sessionUser = toSessionUser(auth);
      setTokenRole(sessionUser.role);
      setUser(sessionUser);
      return sessionUser;
    },
    [],
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setTokenRole(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const currentUser = await fetchCurrentUser();
    const sessionUser = toSessionUser(currentUser);
    setTokenRole(sessionUser.role);
    setUser(sessionUser);
    return currentUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? tokenRole,
      isAuthenticated: Boolean(user),
      isInitializing,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, tokenRole, isInitializing, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
