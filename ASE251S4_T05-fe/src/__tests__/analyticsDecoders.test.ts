import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { analyticsService } from '../features/dashboard/services/analyticsService';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

// Responses copied from Backend 2 (Flask) so the decoders follow its real field names.
const BACKEND_RESPONSES: Record<string, unknown> = {
  '/campo/actividades/resumen': {
    total_actividades: 4,
    actividades_completadas: 3,
    actividades_pendientes: 1,
    tasa_cumplimiento_pct: 75,
    costo_total_acumulado: 1200,
  },
  '/campo/insumos/resumen': { total_insumos: 15, stock_total_unidades: 900, valor_total_inventario: 5000, insumos_stock_critico: 1 },
  '/campo/actividades/por-tipo': [{ tipo_actividad: 'RIEGO', total_actividades: 2, costo_total: 800 }],
  '/campo/insumos/por-tipo': [
    { tipo_insumo: 'FERTILIZANTE', total_items: 6, stock_acumulado: 420, valor_acumulado: 2550, porcentaje_valor: 51 },
  ],
  '/campo/insumos/stock-critico': [
    { id: 'INS-001', nombre: 'Urea', tipo_insumo: 'FERTILIZANTE', stock: 5, unidad_medida: 'saco', proveedor: 'Yara' },
  ],
  '/campo/insumos/consumo': [{ id_insumo: 'INS-001', nombre: 'Urea', cantidad_consumida: 10, gasto_total: 300, stock: 5 }],
  '/personal/resumen': {
    usuarios_registrados: 60,
    usuarios_activos: 55,
    total_asignaciones: 3,
    horas_trabajadas_totales: 24,
    costo_total_mano_obra: 900,
    costo_promedio_hora: 37.5,
  },
  '/personal/por-rol': [{ rol: 'ADMIN', total: 18, porcentaje: 30 }],
  '/personal/mano-obra-por-actividad': [{ tipo_actividad: 'RIEGO', asignaciones: 2, horas: 16, costo: 600 }],
  '/personal/ranking-trabajadores': [
    { id_usuario: 'USR-1', trabajador: 'Ana Félix', rol: 'OPERARIO', asignaciones: 2, costo_mano_obra: 450 },
  ],
};

function mockAnalyticsBackend(): void {
  globalThis.fetch = async (input) => {
    const url = String(input);
    const path = Object.keys(BACKEND_RESPONSES).find((candidate) => url.endsWith(candidate));
    const body = { success: true, message: 'OK', data: path ? BACKEND_RESPONSES[path] : [] };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

describe('analytics decoders follow Backend 2 field names', () => {
  it('reads field operation counts, category totals and critical supply ids', async () => {
    mockAnalyticsBackend();
    const data = await analyticsService.getFieldOperations();

    assert.equal(data.activities.completed, 3);
    assert.equal(data.activities.pending, 1);
    assert.equal(data.activitiesByType[0]?.count, 2);
    assert.deepEqual(
      [data.suppliesByType[0]?.items, data.suppliesByType[0]?.stock, data.suppliesByType[0]?.value],
      [6, 420, 2550],
    );
    assert.equal(data.criticalStock[0]?.supplyId, 'INS-001');
    assert.equal(data.topConsumption[0]?.currentStock, 5);
  });

  it('reads workforce totals, role counts, labor cost and worker names', async () => {
    mockAnalyticsBackend();
    const data = await analyticsService.getWorkforceAnalytics();

    assert.equal(data.summary.totalUsers, 60);
    assert.equal(data.summary.totalHoursWorked, 24);
    assert.equal(data.byRole[0]?.count, 18);
    assert.deepEqual([data.laborByActivity[0]?.hoursWorked, data.laborByActivity[0]?.laborCost], [16, 600]);
    assert.deepEqual([data.workerRanking[0]?.fullName, data.workerRanking[0]?.accumulatedCost], ['Ana Félix', 450]);
  });
});
