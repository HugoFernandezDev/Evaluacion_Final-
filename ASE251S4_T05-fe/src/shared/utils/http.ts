import type { ResponseDecoder } from '../types/common.types';

function normalizeEnvUrl(configured: string | undefined, fallback: string): string {
  const trimmed = configured?.trim();
  return trimmed ? trimmed : fallback;
}

export const API_BASE_URL = normalizeEnvUrl(import.meta.env?.VITE_API_URL, '/api');
export const ANALYTICS_BASE_URL = normalizeEnvUrl(
  import.meta.env?.VITE_ANALYTICS_URL,
  '/api/v1/analytics',
);
export const DEFAULT_TIMEOUT_MS = 15_000;

export const AUTH_TOKEN_STORAGE_KEY = 'agro_token';
export const AUTH_USER_STORAGE_KEY = 'agro_user';

export class HttpError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

type UnauthorizedHandler = (reason: string) => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let unauthorizedNotified = false;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
  if (handler) {
    unauthorizedNotified = false;
  }
}

export function resetUnauthorizedNotification(): void {
  unauthorizedNotified = false;
}

export function encodePathParam(value: string | number): string {
  return encodeURIComponent(String(value).trim());
}

export interface HttpRequestOptions extends Omit<RequestInit, 'signal'> {
  signal?: AbortSignal;
  timeoutMs?: number;
  skipUnauthorizedRedirect?: boolean;
}

function getStoredAuthToken(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
}

function sanitizeServerMessage(candidate: unknown, status: number): string {
  if (typeof candidate === 'string') {
    const trimmed = candidate.trim();
    const looksInternal =
      trimmed.length === 0 ||
      trimmed.length > 260 ||
      /exception|stacktrace|java\.|org\.springframework|sqlstate|syntax error|at\s+\w+\./i.test(trimmed);
    if (!looksInternal) {
      return trimmed;
    }
  }

  if (status === 400) return 'Los datos enviados no son válidos. Revise los campos e intente nuevamente.';
  if (status === 401) return 'Credenciales inválidas o sesión expirada. Inicie sesión nuevamente.';
  if (status === 403) return 'No cuenta con permisos suficientes para realizar esta operación.';
  if (status === 404) return 'El recurso solicitado no fue encontrado.';
  if (status === 409) return 'No se pudo completar la operación por un conflicto de datos.';
  return 'Ocurrió un error al comunicarse con el servidor. Intente nuevamente.';
}

function extractSafeErrorMessage(parsedBody: unknown, status: number): string {
  if (parsedBody && typeof parsedBody === 'object' && !Array.isArray(parsedBody)) {
    const body = parsedBody as Record<string, unknown>;
    const validationErrors = body.errors;
    if (validationErrors && typeof validationErrors === 'object' && !Array.isArray(validationErrors)) {
      const details = Object.values(validationErrors)
        .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
        .slice(0, 4)
        .join('. ');
      if (details) return sanitizeServerMessage(details, status);
    }
    const serverMessage = body.message ?? body.error;
    return sanitizeServerMessage(serverMessage, status);
  }
  return sanitizeServerMessage(null, status);
}

function parseJsonSafe(rawText: string): unknown {
  try {
    return JSON.parse(rawText) as unknown;
  } catch {
    return null;
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

async function executeFetch(
  url: string,
  options: HttpRequestOptions = {},
): Promise<Response> {
  const {
    signal: externalSignal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    skipUnauthorizedRedirect = false,
    headers: customHeaders,
    ...restOptions
  } = options;

  const headers = new Headers(customHeaders ?? {});
  const isFormData = typeof FormData !== 'undefined' && restOptions.body instanceof FormData;
  if (!headers.has('Content-Type') && !isFormData && restOptions.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredAuthToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      const abortErr = new Error('Solicitud cancelada');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...restOptions,
      headers,
      signal: controller.signal,
    });
  } catch (error: unknown) {
    if (timedOut) {
      throw new HttpError(
        `Tiempo de espera agotado (${Math.round(timeoutMs / 1000)}s): No se pudo conectar con el servidor.`,
        408,
      );
    }
    if (isAbortError(error) || externalSignal?.aborted) {
      throw error;
    }
    throw new HttpError(
      'No se pudo establecer conexión con el servidor. Verifique su red y disponibilidad del backend.',
      0,
    );
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (!response.ok) {
    const rawText = await response.text();
    const parsedError = rawText ? parseJsonSafe(rawText) : null;
    const message = extractSafeErrorMessage(parsedError, response.status);

    if (response.status === 401 && !skipUnauthorizedRedirect && unauthorizedHandler && !unauthorizedNotified) {
      unauthorizedNotified = true;
      unauthorizedHandler('Tu sesión ha expirado. Inicia sesión nuevamente para continuar.');
    }

    throw new HttpError(message, response.status);
  }

  return response;
}

export async function request<T>(
  url: string,
  decoder: ResponseDecoder<T>,
  options: HttpRequestOptions = {},
): Promise<T> {
  const response = await executeFetch(url, options);

  if (response.status === 204) {
    try {
      return decoder(null);
    } catch (error: unknown) {
      throw new HttpError(
        error instanceof Error ? error.message : 'Respuesta vacía inesperada del servidor.',
        502,
      );
    }
  }

  const rawText = await response.text();
  const contentType = response.headers.get('content-type') ?? '';

  if (contentType.includes('application/json') || rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
    const parsed = rawText ? parseJsonSafe(rawText) : null;
    if (rawText && parsed === null) {
      throw new HttpError('Respuesta JSON malformada del servidor.', 502);
    }
    try {
      return decoder(parsed);
    } catch (error: unknown) {
      throw new HttpError(
        error instanceof Error ? error.message : 'La respuesta del servidor no coincide con el contrato esperado.',
        502,
      );
    }
  }

  try {
    return decoder(rawText);
  } catch (error: unknown) {
    throw new HttpError(
      error instanceof Error ? error.message : 'Formato de respuesta no soportado por el cliente.',
      502,
    );
  }
}

export const voidDecoder: ResponseDecoder<void> = () => undefined;

export const http = {
  get<T>(endpoint: string, decoder: ResponseDecoder<T>, options?: HttpRequestOptions): Promise<T> {
    return request<T>(`${API_BASE_URL}${endpoint}`, decoder, options);
  },

  post<T>(
    endpoint: string,
    body: unknown,
    decoder: ResponseDecoder<T>,
    options?: HttpRequestOptions,
  ): Promise<T> {
    return request<T>(`${API_BASE_URL}${endpoint}`, decoder, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  put<T>(
    endpoint: string,
    body: unknown,
    decoder: ResponseDecoder<T>,
    options?: HttpRequestOptions,
  ): Promise<T> {
    return request<T>(`${API_BASE_URL}${endpoint}`, decoder, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  patch<T>(
    endpoint: string,
    decoder: ResponseDecoder<T>,
    body?: unknown,
    options?: HttpRequestOptions,
  ): Promise<T> {
    return request<T>(`${API_BASE_URL}${endpoint}`, decoder, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  delete<T>(endpoint: string, decoder: ResponseDecoder<T>, options?: HttpRequestOptions): Promise<T> {
    return request<T>(`${API_BASE_URL}${endpoint}`, decoder, {
      ...options,
      method: 'DELETE',
    });
  },

  getAnalytics<T>(
    endpoint: string,
    decoder: ResponseDecoder<T>,
    options?: HttpRequestOptions,
  ): Promise<T> {
    return request<T>(`${ANALYTICS_BASE_URL}${endpoint}`, decoder, options);
  },

  async downloadBlob(endpoint: string, options?: HttpRequestOptions): Promise<Blob> {
    const response = await executeFetch(`${API_BASE_URL}${endpoint}`, options);
    return response.blob();
  },
};

export const apiClient = http;
