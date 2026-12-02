import {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiClientService, AuthService } from '../services';
import type { UserSession } from '../types';
import { AuthStoreContext, type AuthStoreState } from './auth.store';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<UserSession | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  const sessionRef = useRef<UserSession | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    ApiClientService.registerTokenProvider(() => sessionRef.current?.token ?? null);

    let mounted = true;
    AuthService.restoreSession()
      .then((restoredSession) => {
        if (!mounted) return;
        sessionRef.current = restoredSession;
        setSession(restoredSession);
      })
      .finally(() => {
        if (mounted) {
          setIsHydrating(false);
        }
      });

    return () => {
      mounted = false;
      ApiClientService.registerTokenProvider(() => null);
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const authenticatedSession = await AuthService.login({ email, password });
    sessionRef.current = authenticatedSession;
    setSession(authenticatedSession);
  }, []);

  const signOut = useCallback(async () => {
    sessionRef.current = null;
    setSession(null);
    await AuthService.clearSession();
  }, []);

  useEffect(() => {
    ApiClientService.registerUnauthorizedHandler(() => {
      if (sessionRef.current) {
        void signOut();
      }
    });

    return () => {
      ApiClientService.registerUnauthorizedHandler(() => undefined);
    };
  }, [signOut]);

  const value = useMemo<AuthStoreState>(
    () => ({ session, isHydrating, signIn, signOut }),
    [session, isHydrating, signIn, signOut],
  );

  return <AuthStoreContext.Provider value={value}>{children}</AuthStoreContext.Provider>;
}
