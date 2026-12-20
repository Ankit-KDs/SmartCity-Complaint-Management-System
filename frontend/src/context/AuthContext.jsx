import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/authApi';
import { ROLES } from '../utils/roles';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(() => sessionStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem('token')));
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
        sessionStorage.removeItem('token');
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

  const login = useCallback(
    async (credentials) => {
      const response = await authApi.login(credentials);
      skipMeFetchRef.current = true;
      sessionStorage.setItem('token', response.token);
      queryClient.clear();
      setToken(response.token);
      setUser(response.user);
      setLoading(false);
      return response.user;
    },
    [queryClient]
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem('token');
    localStorage.removeItem('token');
    queryClient.clear();
    setToken(null);
    setUser(null);
  }, [queryClient]);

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
