import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../api/authApi';
import { ROLES } from '../utils/roles';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));
  const skipMeFetchRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadCurrentUser() {
      if (!token) {
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      if (skipMeFetchRef.current) {
        skipMeFetchRef.current = false;
        if (active) {
          setLoading(false);
        }
        return;
      }

      try {
        const profile = await authApi.me();
        if (active) {
          setUser(profile);
        }
      } catch {
        localStorage.removeItem('token');
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCurrentUser();
    return () => {
      active = false;
    };
  }, [token]);

  const login = useCallback(async (credentials) => {
    const response = await authApi.login(credentials);
    skipMeFetchRef.current = true;
    localStorage.setItem('token', response.token);
    setToken(response.token);
    setUser(response.user);
    setLoading(false);
    return response.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!user?.role) return false;
      if (!allowedRoles || allowedRoles.length === 0) return true;
      return allowedRoles.includes(user.role);
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      isCitizen: user?.role === ROLES.CITIZEN,
      isOfficer: user?.role === ROLES.OFFICER,
      isStateAdmin: user?.role === ROLES.STATE_ADMIN,
      isSuperAdmin: user?.role === ROLES.SUPER_ADMIN,
      isAdmin: user?.role === ROLES.STATE_ADMIN || user?.role === ROLES.SUPER_ADMIN,
      hasRole,
      login,
      logout,
    }),
    [user, token, loading, hasRole, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
