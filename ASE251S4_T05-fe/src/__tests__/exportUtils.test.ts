import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { exportToExcel } from '../shared/utils/exportUtils';
import { HttpError } from '../shared/utils/http';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('exportUtils error propagation', () => {
  it('propagates HTTP 403 Forbidden instead of silently masking with CSV fallback', async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: 'Acceso denegado' }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      });

    await assert.rejects(
      () =>
        exportToExcel('/insumos', 'Insumos', [{ id: '1' }], [
          { header: 'ID', getValue: (item) => item.id },
        ]),
      (error: unknown) => error instanceof HttpError && error.status === 403,
    );
  });

  it('propagates HTTP 500 Internal Server Error instead of silently masking', async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: 'Internal failure' }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      });

    await assert.rejects(
      () =>
        exportToExcel('/insumos', 'Insumos', [{ id: '1' }], [
          { header: 'ID', getValue: (item) => item.id },
        ]),
      (error: unknown) => error instanceof HttpError && error.status === 500,
    );
  });
});
