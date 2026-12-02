import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { authService } from '../../features/auth/services/authService';
import type { AuthUser } from '../../features/auth/types/auth.types';
import { registerUnauthorizedHandler } from '../../shared/utils/http';
import { SessionContext } from '../../shared/hooks/useSession';
import type { SessionContextValue } from '../../shared/types/session.types';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => authService.getStoredUser());
  const [token, setToken] = useState<string | null>(() => authService.getStoredToken());
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  const logout = useCallback((reason?: string) => {
    authService.logout();
    setUser(null);
    setToken(null);
    if (reason) {
      setSessionMessage(reason);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login({ email, password });
    setUser(result.user);
    setToken(result.token);
    setSessionMessage(null);
  }, []);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler((reason) => {
      logout(reason);
    });
    return () => registerUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      sessionMessage,
      clearSessionMessage,
      login,
      logout,
    }),
    [user, token, sessionMessage, clearSessionMessage, login, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};
