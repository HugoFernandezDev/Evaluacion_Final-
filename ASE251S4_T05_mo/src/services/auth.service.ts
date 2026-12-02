import type { LoginRequest, UserSession } from '../types';
import { ApiClientService } from './api-client.service';
import { SecureStorageService } from './secure-storage.service';
import { WireMapperService } from './wire-mapper.service';

const SESSION_STORAGE_KEY = 'agropacayales_user_session';

function isValidStoredSession(candidate: unknown): candidate is UserSession {
  if (!candidate || typeof candidate !== 'object') return false;
  const session = candidate as Partial<UserSession>;
  return (
    typeof session.id === 'string' &&
    typeof session.firstName === 'string' &&
    typeof session.lastName === 'string' &&
    typeof session.email === 'string' &&
    typeof session.role === 'string' &&
    typeof session.token === 'string' &&
    session.token.length > 0
  );
}

export class AuthService {
  static async login(credentials: LoginRequest): Promise<UserSession> {
    const wirePayload = WireMapperService.encodeLoginRequest(credentials);

    const session = await ApiClientService.request<UserSession>(
      '/auth/login',
      WireMapperService.decodeUserSession,
      {
        method: 'POST',
        body: JSON.stringify(wirePayload),
      },
    );

    await AuthService.persistSession(session);
    return session;
  }

  static async persistSession(session: UserSession): Promise<void> {
    await SecureStorageService.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }

  static async restoreSession(): Promise<UserSession | null> {
    try {
      const serialized = await SecureStorageService.getItem(SESSION_STORAGE_KEY);
      if (!serialized) return null;
      const parsed: unknown = JSON.parse(serialized);
      if (!isValidStoredSession(parsed)) {
        await SecureStorageService.deleteItem(SESSION_STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      await SecureStorageService.deleteItem(SESSION_STORAGE_KEY);
      return null;
    }
  }

  static async clearSession(): Promise<void> {
    await SecureStorageService.deleteItem(SESSION_STORAGE_KEY);
  }
}
