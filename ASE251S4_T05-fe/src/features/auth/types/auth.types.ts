import type { SessionUser } from '../../../shared/types/session.types';

export type AuthUser = SessionUser;

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResult {
  user: AuthUser;
  token: string;
}
