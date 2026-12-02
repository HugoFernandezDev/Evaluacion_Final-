import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { assertObject, readString } from '../shared/utils/decoders';
import {
  encodePathParam,
  HttpError,
  http,
  registerUnauthorizedHandler,
  resetUnauthorizedNotification,
  voidDecoder,
} from '../shared/utils/http';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  registerUnauthorizedHandler(null);
  resetUnauthorizedNotification();
});

describe('http client', () => {
  it('encodes path parameters safely', () => {
    assert.equal(encodePathParam('INS/001?x=1'), 'INS%2F001%3Fx%3D1');
    assert.equal(encodePathParam('  42  '), '42');
  });

  it('decodes valid JSON payloads through runtime decoder (happy path)', async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ 'nombre': 'Urea' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });

    const result = await http.get('/insumos/1', (raw) => {
      const obj = assertObject(raw, 'sample');
      return readString(obj, 'nombre');
    });

    assert.equal(result, 'Urea');
  });

  it('handles 204 No Content via voidDecoder', async () => {
    globalThis.fetch = async () => new Response(null, { status: 204 });
    const result = await http.patch('/insumos/1/eliminar', voidDecoder);
    assert.equal(result, undefined);
  });

  it('invokes unauthorized handler once on HTTP 401 and throws HttpError(401)', async () => {
    const reasons: string[] = [];
    registerUnauthorizedHandler((reason) => reasons.push(reason));

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: 'Token expirado' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      });

    await assert.rejects(
      () => http.get('/insumos', voidDecoder),
      (error: unknown) => error instanceof HttpError && error.status === 401,
    );
    await assert.rejects(() => http.get('/parcelas', voidDecoder));

    assert.equal(reasons.length, 1);
  });

  it('sanitizes internal stack traces on HTTP 500 errors', async () => {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({ message: 'java.lang.NullPointerException at org.springframework.web' }),
        {
          status: 500,
          headers: { 'content-type': 'application/json' },
        },
      );

    await assert.rejects(
      () => http.get('/insumos', voidDecoder),
      (error: unknown) =>
        error instanceof HttpError &&
        error.status === 500 &&
        !error.message.includes('NullPointerException'),
    );
  });

  it('rejects malformed JSON with HttpError(502)', async () => {
    globalThis.fetch = async () =>
      new Response('{invalid-json', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });

    await assert.rejects(
      () => http.get('/insumos', voidDecoder),
      (error: unknown) => error instanceof HttpError && error.status === 502,
    );
  });

  it('rejects contract mismatch caught by decoder with HttpError(502)', async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ unexpected: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });

    await assert.rejects(
      () => http.get('/insumos', (raw) => {
        if (!Array.isArray(raw)) throw new Error('Expected array');
        return raw;
      }),
      (error: unknown) => error instanceof HttpError && error.status === 502,
    );
  });

  it('rejects aborted requests immediately', async () => {
    const controller = new AbortController();
    controller.abort();

    await assert.rejects(
      () => http.get('/insumos', voidDecoder, { signal: controller.signal }),
      (error: unknown) => error instanceof Error && error.name === 'AbortError',
    );
  });
});
