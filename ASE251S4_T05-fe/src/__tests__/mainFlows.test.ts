import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it } from 'node:test';
import type { Crop } from '../features/crops/types/crop.types';
import { authService } from '../features/auth/services/authService';
import { harvestService } from '../features/harvests/services/harvestService';
import type { HarvestHeaderState } from '../features/harvests/types/harvest.types';
import {
  buildHarvestPayload,
  enrichHarvestLine,
  MAX_SPOILAGE_PERCENT,
  summarizeHarvestLines,
  validateHarvestHeader,
} from '../features/harvests/utils/harvestCalculations';
import { hasTransactionErrors } from '../shared/utils/transactionForm';

interface RecordedRequest {
  url: string;
  method: string;
  authorization: string | null;
  body: unknown;
}

const SESSION_TOKEN = 'session-token-123';
const TODAY_ISO = '2026-11-30';
const HARVEST_DATE = '2026-11-28';
const CREATED_HARVEST_ID = 7;
const SAMPLE_CROP: Crop = {
  id: 3,
  name: 'Palta Hass',
  cropType: 'Frutal',
  variety: 'Hass',
  plotId: 'PARC-001',
  plotName: 'Lote Sur',
  active: true,
};

const originalFetch = globalThis.fetch;
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

function createMemoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => Array.from(entries.keys())[index] ?? null,
    removeItem: (key) => {
      entries.delete(key);
    },
    setItem: (key, value) => {
      entries.set(key, String(value));
    },
  };
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

// Simulates Backend 1: login issues a token and harvest creation echoes the saved record.
function mockBackend(requests: RecordedRequest[]): void {
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    requests.push({ url, method: init?.method ?? 'GET', authorization: headers.get('Authorization'), body });
    if (url.endsWith('/auth/login')) {
      return jsonResponse({
        id: 'USR-ADM-100',
        nombre: 'Carlos',
        apellido: 'Salazar',
        correo: 'carlos@agropacayales.com',
        rol: 'ADMIN',
        token: SESSION_TOKEN,
      });
    }
    return jsonResponse({ idHarvest: CREATED_HARVEST_ID, ...(body as object), estado: true }, 201);
  };
}

before(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  });
});

after(() => {
  if (originalStorage) {
    Object.defineProperty(globalThis, 'localStorage', originalStorage);
  } else {
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  authService.logout();
});

describe('main flow: login and register a harvest', () => {
  it('signs in, sends the session token with the harvest and signs out', async () => {
    const requests: RecordedRequest[] = [];
    mockBackend(requests);

    const session = await authService.login({ email: 'carlos@agropacayales.com', password: 'Password123!' });
    assert.equal(session.user.role, 'ADMIN');
    assert.equal(authService.getStoredToken(), SESSION_TOKEN);

    const header: HarvestHeaderState = { harvestDate: HARVEST_DATE, supervisor: 'Ing. Rosa Flores' };
    const lines = [enrichHarvestLine({ cropId: SAMPLE_CROP.id, optimalKilos: 950, spoilageKilos: 50 }, SAMPLE_CROP)];
    const headerErrors = validateHarvestHeader(header, TODAY_ISO);
    assert.equal(hasTransactionErrors(headerErrors, lines), false);
    assert.equal(summarizeHarvestLines(lines).totalGlobalKilos, 1000);

    const saved = await harvestService.create(buildHarvestPayload(header, lines));
    assert.equal(saved.id, CREATED_HARVEST_ID);
    assert.equal(saved.supervisor, 'Ing. Rosa Flores');
    assert.equal(saved.details[0]?.optimalKilos, 950);

    const harvestRequest = requests.find((request) => request.url.endsWith('/harvest'));
    assert.equal(harvestRequest?.method, 'POST');
    assert.equal(harvestRequest?.authorization, `Bearer ${SESSION_TOKEN}`);

    authService.logout();
    assert.equal(authService.getStoredToken(), null);
    assert.equal(authService.getStoredUser(), null);
  });

  it('blocks the harvest before sending it when the spoilage limit or the header is invalid', () => {
    const header: HarvestHeaderState = { harvestDate: '2999-01-01', supervisor: 'Al' };
    const lines = [enrichHarvestLine({ cropId: SAMPLE_CROP.id, optimalKilos: 50, spoilageKilos: 50 }, SAMPLE_CROP)];
    const headerErrors = validateHarvestHeader(header, TODAY_ISO);

    assert.ok(headerErrors.harvestDate);
    assert.ok(headerErrors.supervisor);
    assert.match(lines[0]?.error ?? '', new RegExp(`${MAX_SPOILAGE_PERCENT}%`));
    assert.equal(hasTransactionErrors(headerErrors, lines), true);
  });
});
