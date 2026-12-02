/** Neutral session contract shared by the app shell and every feature. */
export interface SessionUser {
  id: string;
  firstName: string;
  lastName?: string;
  email: string;
  role: string;
  active?: boolean;
}

export interface SessionContextValue {
  user: SessionUser | null;
  token: string | null;
  isAuthenticated: boolean;
  sessionMessage: string | null;
  clearSessionMessage: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: (reason?: string) => void;
}
