import { createContext, useContext } from 'react';
import type { SessionContextValue } from '../types/session.types';

export const SessionContext = createContext<SessionContextValue | undefined>(undefined);

/** Current session; the app shell provides it so features never import each other to read it. */
export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within the session provider');
  }
  return context;
}
