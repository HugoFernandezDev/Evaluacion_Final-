import { ANALYTICS_URL, API_TIMEOUT_MS, BASE_URL } from '../constants';
import type { ApiErrorBody, RequestOptions, ResponseDecoder } from '../types';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type TokenProvider = () => string | null;
type UnauthorizedHandler = () => void;

let tokenProvider: TokenProvider = () => null;
let unauthorizedHandler: UnauthorizedHandler = () => undefined;

function safeParseJson(rawText: string): ApiErrorBody | unknown {
  try {
    return JSON.parse(rawText) as unknown;
  } catch {
    return { message: rawText };
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function buildErrorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const errorBody = body as ApiErrorBody;
    const fieldDetails =
      errorBody.errors && typeof errorBody.errors === 'object' && !Array.isArray(errorBody.errors)
        ? `: ${Object.values(errorBody.errors).join(', ')}`
        : '';
    const baseMessage = errorBody.message ?? errorBody.error ?? `Error ${status}`;
    return `${baseMessage}${fieldDetails}`;
  }
  return `Error ${status}`;
}

export class ApiClientService {
  static registerTokenProvider(provider: TokenProvider): void {
    tokenProvider = provider;
  }

  /** Registers the callback that invalidates the persisted session when the API answers HTTP 401. */
  static registerUnauthorizedHandler(handler: UnauthorizedHandler): void {
    unauthorizedHandler = handler;
  }

  static async send<T>(
    baseUrl: string,
    path: string,
    decoder: ResponseDecoder<T>,
    options: RequestOptions = {},
  ): Promise<T> {
    const { signal: externalSignal, timeoutMs = API_TIMEOUT_MS, headers, ...restOptions } = options;
    const isFormData = typeof FormData !== 'undefined' && restOptions.body instanceof FormData;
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
        const abortError = new Error('Solicitud cancelada');
        abortError.name = 'AbortError';
        throw abortError;
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const token = tokenProvider();
    let response: Response;

    try {
      response = await fetch(`${baseUrl}${path}`, {
        ...restOptions,
        signal: controller.signal,
        headers: {
          ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
      });
    } catch (error) {
      if (timedOut) {
        throw new ApiError(
          `Tiempo de espera agotado (${Math.round(timeoutMs / 1000)}s) al conectar con ${baseUrl}.`,
          408,
        );
      }
      if (isAbortError(error) || externalSignal?.aborted) {
        throw error;
      }
      throw new ApiError(
        `No se pudo conectar con el servidor (${baseUrl}). Revise la URL y su red.`,
        0,
      );
    } finally {
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }

    const rawText = await response.text();
    const parsedBody = rawText ? safeParseJson(rawText) : null;

    if (response.status === 401 && token) {
      // An authenticated request was rejected: the session expired. Clear it once and never retry.
      unauthorizedHandler();
      throw new ApiError('Su sesión expiró. Inicie sesión nuevamente.', 401);
    }

    if (!response.ok) {
      throw new ApiError(buildErrorMessage(parsedBody, response.status), response.status);
    }

    try {
      return decoder(parsedBody);
    } catch (error) {
      throw new ApiError(
        error instanceof Error ? error.message : 'Respuesta inválida del servidor.',
        502,
      );
    }
  }

  static request<T>(
    path: string,
    decoder: ResponseDecoder<T>,
    options?: RequestOptions,
  ): Promise<T> {
    return ApiClientService.send<T>(BASE_URL, path, decoder, options);
  }

  static requestAnalytics<T>(
    path: string,
    decoder: ResponseDecoder<T>,
    options?: RequestOptions,
  ): Promise<T> {
    return ApiClientService.send<T>(
      ANALYTICS_URL,
      path,
      (raw) => {
        if (!raw || typeof raw !== 'object' || !('data' in raw)) {
          throw new Error('Invalid analytics response envelope.');
        }
        return decoder((raw as { data: unknown }).data);
      },
      options,
    );
  }

  static buildDownloadUrl(path: string): string {
    return `${BASE_URL}${path}`;
  }
}
