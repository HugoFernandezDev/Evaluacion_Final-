import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';
import { activityService } from '../features/activities/services/activityService';
import { assignmentService } from '../features/assignments/services/assignmentService';
import { authService } from '../features/auth/services/authService';
import { cropService } from '../features/crops/services/cropService';
import { analyticsService } from '../features/dashboard/services/analyticsService';
import { fieldRecordService } from '../features/field-records/services/fieldRecordService';
import { harvestService } from '../features/harvests/services/harvestService';
import { plotService } from '../features/plots/services/plotService';
import { supplyService } from '../features/supplies/services/supplyService';
import { userService } from '../features/users/services/userService';
import { ANALYTICS_BASE_URL, API_BASE_URL } from '../shared/utils/http';

const CONTRACT_PATH = 'docs/api-contract.yaml';
const SAMPLE_ID = 'ID-1';
const SAMPLE_NUMERIC_ID = 7;
const originalFetch = globalThis.fetch;

interface RecordedCall {
  method: string;
  path: string;
}

const SUPPLY_FORM = {
  name: 'Urea',
  description: '',
  unitPrice: 10,
  stock: 5,
  unitOfMeasure: 'kg',
  supplyType: 'FERTILIZANTE',
  supplier: '',
  presentation: '',
};
const PLOT_FORM = {
  name: 'Lote 1',
  location: '',
  areaHectares: 2,
  soilType: 'Franco',
  supervisor: '',
  irrigationStatus: 'Completo',
  currentCrop: '',
  estimatedProduction: '',
  notes: '',
};
const USER_FORM = { firstName: 'Ana', lastName: 'Félix', email: 'ana@agro.pe', password: 'secreto', role: 'ADMIN' };
const CROP_FORM = {
  name: 'Palta',
  cropType: 'FRUTAL',
  variety: 'Hass',
  plotId: SAMPLE_ID,
  plantingDate: '2024-01-01',
  irrigationFrequencyDays: 3,
  idealTemperature: 22,
  requiresShade: false,
  notes: '',
};

/** Reads every ``path -> verbs`` pair declared in the OpenAPI contract. */
function loadContractOperations(): Map<string, Set<string>> {
  const operations = new Map<string, Set<string>>();
  let currentPath: string | null = null;
  for (const line of readFileSync(CONTRACT_PATH, 'utf-8').split('\n')) {
    const pathMatch = /^ {2}(\/\S+):\s*$/.exec(line);
    if (pathMatch) {
      currentPath = pathMatch[1];
      operations.set(currentPath, new Set());
      continue;
    }
    const verbMatch = /^ {4}(get|post|put|patch|delete):/.exec(line);
    if (verbMatch && currentPath) operations.get(currentPath)?.add(verbMatch[1].toUpperCase());
    if (/^\S/.test(line)) currentPath = null;
  }
  return operations;
}

function toRelativePath(url: string): string {
  const pathname = url.split('?')[0];
  if (pathname.startsWith(ANALYTICS_BASE_URL)) return pathname.slice(ANALYTICS_BASE_URL.length);
  return pathname.startsWith(API_BASE_URL) ? pathname.slice(API_BASE_URL.length) : pathname;
}

function isDeclared(operations: Map<string, Set<string>>, call: RecordedCall): boolean {
  return [...operations.entries()].some(([template, verbs]) => {
    const pattern = new RegExp(`^${template.replace(/\{[^}]+\}/g, '[^/]+')}$`);
    return pattern.test(call.path) && verbs.has(call.method);
  });
}

function recordFetchCalls(calls: RecordedCall[]): void {
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push({ method: (init?.method ?? 'GET').toUpperCase(), path: toRelativePath(url) });
    return new Response(JSON.stringify({}), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

/** Every request issued by the services; decoding failures are irrelevant to the route check. */
const SERVICE_CALLS: Array<() => Promise<unknown>> = [
  () => authService.login({ email: USER_FORM.email, password: 'secreto' }),
  () => supplyService.list(),
  () => supplyService.listByStatus(true),
  () => supplyService.create(SUPPLY_FORM),
  () => supplyService.update(SAMPLE_ID, SUPPLY_FORM),
  () => supplyService.deactivate(SAMPLE_ID),
  () => supplyService.restore(SAMPLE_ID),
  () => plotService.list(),
  () => plotService.listByStatus(false),
  () => plotService.create(PLOT_FORM),
  () => plotService.update(SAMPLE_ID, PLOT_FORM),
  () => plotService.deactivate(SAMPLE_ID),
  () => plotService.restore(SAMPLE_ID),
  () => userService.list(),
  () => userService.listByStatus(true),
  () => userService.create(USER_FORM),
  () => userService.update(SAMPLE_ID, USER_FORM),
  () => userService.deactivate(SAMPLE_ID),
  () => userService.restore(SAMPLE_ID),
  () => cropService.list(),
  () => cropService.listByStatus(true),
  () => cropService.create(CROP_FORM),
  () => cropService.update(SAMPLE_NUMERIC_ID, CROP_FORM),
  () => cropService.deactivate(SAMPLE_NUMERIC_ID),
  () => cropService.restore(SAMPLE_NUMERIC_ID),
  () => fieldRecordService.list(),
  () => fieldRecordService.getById(SAMPLE_ID),
  () => harvestService.list(),
  () =>
    harvestService.create({
      supervisor: 'Ana',
      harvestDate: '2024-01-01',
      details: [{ cropId: SAMPLE_NUMERIC_ID, optimalKilos: 100, spoilageKilos: 5 }],
    }),
  () => activityService.list(),
  () => activityService.getById(SAMPLE_NUMERIC_ID),
  () =>
    activityService.create({
      cropId: SAMPLE_NUMERIC_ID,
      activityType: 'Riego Tecnificado',
      details: [{ supplyId: SAMPLE_ID, quantity: 1 }],
    }),
  () => assignmentService.list(),
  () => assignmentService.getById(SAMPLE_NUMERIC_ID),
  () =>
    assignmentService.create({
      activityId: SAMPLE_NUMERIC_ID,
      hoursWorked: 8,
      details: [{ userId: SAMPLE_ID, laborCost: 60 }],
    }),
  () => analyticsService.getGeneralDashboard(),
  () => analyticsService.getFieldOperations(),
  () => analyticsService.getHarvestOperations(),
  () => analyticsService.getWorkforceAnalytics(),
];

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('API contract', () => {
  it('declares every route and verb the services call', async () => {
    const operations = loadContractOperations();
    const calls: RecordedCall[] = [];
    recordFetchCalls(calls);

    for (const call of SERVICE_CALLS) {
      await call().catch(() => undefined);
    }

    assert.ok(calls.length >= SERVICE_CALLS.length, 'every service call should reach fetch');
    const undeclared = calls.filter((call) => !isDeclared(operations, call));
    assert.deepEqual(undeclared, [], 'calls missing from docs/api-contract.yaml');
  });
});
