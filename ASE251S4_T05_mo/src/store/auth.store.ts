import { createContext, useContext } from 'react';
import type { UserSession } from '../types';

export interface AuthStoreState {
  session: UserSession | null;
  isHydrating: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthStoreContext = createContext<AuthStoreState | null>(null);

export function useAuthStore(): AuthStoreState {
  const context = useContext(AuthStoreContext);
  if (!context) {
    throw new Error('useAuthStore must be used within AuthProvider');
  }
  return context;
}
