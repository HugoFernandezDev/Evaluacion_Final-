import assert from 'node:assert/strict';
import Module from 'node:module';
import { afterEach, describe, it } from 'node:test';
import { WireMapperService } from '../services/wire-mapper.service';

// Provide a lightweight stub for expo-constants in Node test runtime.
const originalLoad = Module._load;

Module._load = function patchedLoad(request: string, parent: unknown, isMain: boolean) {
  if (request === 'expo-constants') {
    return { default: { expoConfig: { extra: { apiUrl: 'http://test.local/api' } } } };
  }
  return originalLoad.call(this, request, parent, isMain);
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ApiClientService, ApiError } = require('../services/api-client.service') as typeof import('../services/api-client.service');

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  ApiClientService.registerTokenProvider(() => null);
  ApiClientService.registerUnauthorizedHandler(() => undefined);
});

describe('ApiClientService transport, response decoding, and error handling', () => {
  it('sends Bearer token and decodes external payload into typed English DTO', async () => {
    let capturedAuthHeader: string | undefined;

    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      capturedAuthHeader = headers.Authorization;
      const rawServerJson =
        '{"id":"sup-1","nombre":"Urea","precio":120.5,"stock":15,"tipoInsumo":"FERTILIZANTE","unidadMedida":"kg","estado":true}';
      return new Response(rawServerJson, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    ApiClientService.registerTokenProvider(() => 'secure-jwt-token');
    const supply = await ApiClientService.send(
      'http://test.local/api',
      '/insumos/sup-1',
      WireMapperService.decodeSupply,
    );

    assert.equal(capturedAuthHeader, 'Bearer secure-jwt-token');
    assert.equal(supply.id, 'sup-1');
    assert.equal(supply.name, 'Urea');
    assert.equal(supply.price, 120.5);
    assert.equal(supply.stock, 15);
    assert.equal(supply.supplyType, 'FERTILIZANTE');
    assert.equal(supply.unitOfMeasure, 'kg');
    assert.equal(supply.active, true);
  });

  it('rejects malformed server responses with ApiError 502 via runtime decoder', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ invalid: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () =>
        ApiClientService.send(
          'http://test.local/api',
          '/auth/login',
          WireMapperService.decodeUserSession,
        ),
      (err: unknown) => {
        if (!(err instanceof ApiError)) return false;
        assert.equal(err.status, 502);
        assert.match(err.message, /Invalid server response for UserSession/);
        return true;
      },
    );
  });

  it('throws ApiError with HTTP 401 message for invalid credentials', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Credenciales inválidas' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () =>
        ApiClientService.send(
          'http://test.local/api',
          '/auth/login',
          WireMapperService.decodeUserSession,
          {
            method: 'POST',
            body: JSON.stringify(
              WireMapperService.encodeLoginRequest({ email: 'wrong@agro.com', password: 'bad' }),
            ),
          },
        ),
      (err: unknown) => {
        if (!(err instanceof ApiError)) return false;
        assert.equal(err.status, 401);
        assert.match(err.message, /Credenciales inválidas/);
        return true;
      },
    );
  });

  it('throws ApiError with status 0 when network is unreachable', async () => {
    globalThis.fetch = (async () => {
      throw new TypeError('Network request failed');
    }) as typeof fetch;

    await assert.rejects(
      () =>
        ApiClientService.send(
          'http://test.local/api',
          '/insumos/estado/true',
          (raw) => WireMapperService.decodeMasterList('supplies', raw),
        ),
      (err: unknown) => {
        if (!(err instanceof ApiError)) return false;
        assert.equal(err.status, 0);
        assert.match(err.message, /No se pudo conectar/);
        return true;
      },
    );
  });

  it('aborts and throws ApiError 408 when request exceeds timeoutMs', async () => {
    globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('Aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      })) as typeof fetch;

    await assert.rejects(
      () =>
        ApiClientService.send(
          'http://test.local/api',
          '/fichas-campo/estado/true',
          WireMapperService.decodeFieldRecordList,
          { timeoutMs: 25 },
        ),
      (err: unknown) => {
        if (!(err instanceof ApiError)) return false;
        assert.equal(err.status, 408);
        assert.match(err.message, /Tiempo de espera agotado/);
        return true;
      },
    );
  });

  it('invalidates the session once on HTTP 401 for authenticated requests and does not retry', async () => {
    let fetchCalls = 0;
    let unauthorizedCalls = 0;

    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response(JSON.stringify({ message: 'Token expired' }), { status: 401 });
    }) as typeof fetch;

    ApiClientService.registerTokenProvider(() => 'expired-jwt-token');
    ApiClientService.registerUnauthorizedHandler(() => {
      unauthorizedCalls += 1;
    });

    await assert.rejects(
      () =>
        ApiClientService.send(
          'http://test.local/api',
          '/insumos',
          WireMapperService.decodeSupply,
        ),
      (err: unknown) => {
        if (!(err instanceof ApiError)) return false;
        assert.equal(err.status, 401);
        assert.match(err.message, /sesión expiró/);
        return true;
      },
    );

    assert.equal(unauthorizedCalls, 1);
    assert.equal(fetchCalls, 1);
  });

  it('keeps HTTP 401 as a regular credentials error when no session token was sent', async () => {
    let unauthorizedCalls = 0;

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Credenciales inválidas' }), { status: 401 })) as typeof fetch;

    ApiClientService.registerUnauthorizedHandler(() => {
      unauthorizedCalls += 1;
    });

    await assert.rejects(
      () =>
        ApiClientService.send(
          'http://test.local/api',
          '/auth/login',
          WireMapperService.decodeUserSession,
        ),
      (err: unknown) => {
        if (!(err instanceof ApiError)) return false;
        assert.equal(err.status, 401);
        assert.match(err.message, /Credenciales inválidas/);
        return true;
      },
    );

    assert.equal(unauthorizedCalls, 0);
  });
});
