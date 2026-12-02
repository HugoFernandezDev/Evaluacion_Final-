import { assertObject, readOptionalString, readString } from '../../../shared/utils/decoders';
import {
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
  http,
  resetUnauthorizedNotification,
} from '../../../shared/utils/http';
import type { AuthUser, LoginRequest, LoginResult } from '../types/auth.types';

const AUTH_WIRE = {
  id: 'id',
  firstName: 'nombre',
  lastName: 'apellido',
  email: 'correo',
  password: 'password',
  role: 'rol',
  token: 'token',
} as const;

export function decodeLoginResult(raw: unknown): LoginResult {
  const obj = assertObject(raw, 'LoginResponse');
  const id = readString(obj, AUTH_WIRE.id);
  const firstName = readString(obj, AUTH_WIRE.firstName);
  const email = readString(obj, AUTH_WIRE.email);
  const role = readString(obj, AUTH_WIRE.role);
  const token = readString(obj, AUTH_WIRE.token);

  if (!id || !email || !role || !token) {
    throw new Error('Respuesta de autenticación incompleta del servidor.');
  }

  return {
    user: {
      id,
      firstName,
      lastName: readOptionalString(obj, AUTH_WIRE.lastName),
      email,
      role,
    },
    token,
  };
}

function isValidStoredUser(raw: unknown): raw is AuthUser {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const candidate = raw as Partial<AuthUser>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.firstName === 'string' &&
    typeof candidate.email === 'string' &&
    typeof candidate.role === 'string'
  );
}

export const authService = {
  async login(credentials: LoginRequest): Promise<LoginResult> {
    const wirePayload = {
      [AUTH_WIRE.email]: credentials.email.trim(),
      [AUTH_WIRE.password]: credentials.password,
    };

    const result = await http.post<LoginResult>('/auth/login', wirePayload, decodeLoginResult, {
      skipUnauthorizedRedirect: true,
    });

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, result.token);
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(result.user));
    }
    resetUnauthorizedNotification();
    return result;
  },

  logout(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    }
  },

  getStoredUser(): AuthUser | null {
    if (typeof localStorage === 'undefined') return null;
    const saved = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!saved) return null;
    try {
      const parsed: unknown = JSON.parse(saved);
      if (isValidStoredUser(parsed)) {
        return parsed;
      }
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      return null;
    } catch {
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      return null;
    }
  },

  getStoredToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  },
};
