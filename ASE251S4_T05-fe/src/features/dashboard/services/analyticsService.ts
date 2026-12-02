import {
  assertObject,
  readNumber,
  readOptionalObject,
  readString,
  readUnknownArray,
} from '../../../shared/utils/decoders';
import { http } from '../../../shared/utils/http';
import type {
  ActivityByTypePoint,
  CostCategoryPoint,
  CriticalStockItem,
  CropYieldPoint,
  FieldActivitiesSummary,
  FieldOperationsAnalytics,
  FieldOperationsFilters,
  GeneralDashboardAnalytics,
  HarvestFilters,
  HarvestMonthlyPoint,
  HarvestOperationsAnalytics,
  HarvestQualityPoint,
  HarvestSummaryAnalytics,
  HarvestSupervisorPoint,
  LaborByActivityPoint,
  PlotBySoilPoint,
  PlotYieldPoint,
  RoleDistributionPoint,
  SuppliesSummary,
  SupplyByTypePoint,
  TopConsumedSupplyRow,
  WorkerRankingRow,
  WorkforceAnalytics,
  WorkforceFilters,
  WorkforceMonthlyPoint,
  WorkforceSummaryAnalytics,
} from '../types/analytics.types';

function withQuery(endpoint: string, params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    const trimmed = value?.trim();
    if (trimmed) {
      search.set(key, trimmed);
    }
  });
  const qs = search.toString();
  return qs ? `${endpoint}?${qs}` : endpoint;
}

// Backend 2 field names come first; the older names are kept as fallback for previous deployments.
function unwrapEnvelope(raw: unknown, context: string): unknown {
  const envelope = assertObject(raw, context);
  return 'data' in envelope ? envelope.data : envelope;
}

function decodeTopConsumedSupply(raw: unknown): TopConsumedSupplyRow {
  const source = assertObject(raw, 'top consumed supply');
  return {
    supplyId: readString(source, 'id_insumo'),
    name: readString(source, 'nombre'),
    consumedQuantity: readNumber(source, 'cantidad_consumida', 0),
    totalSpent: readNumber(source, 'gasto_total', 0),
    currentStock: readNumber(source, 'stock', readNumber(source, 'stock_actual', 0)),
  };
}

function decodeCropYield(raw: unknown): CropYieldPoint {
  const source = assertObject(raw, 'crop yield');
  return {
    crop: readString(source, 'cultivo'),
    optimalKilos: readNumber(source, 'kilos_optimos', 0),
    spoilageKilos: readNumber(source, 'kilos_merma', 0),
    spoilageRatePercent: readNumber(source, 'tasa_merma_pct', 0),
  };
}

function decodeCostCategory(raw: unknown): CostCategoryPoint {
  const source = assertObject(raw, 'cost category');
  return {
    category: readString(source, 'categoria'),
    amount: readNumber(source, 'monto', 0),
  };
}

export function decodeGeneralDashboard(raw: unknown): GeneralDashboardAnalytics | null {
  const data = unwrapEnvelope(raw, 'general dashboard');
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const source = data as Record<string, unknown>;
  const cardsObj = readOptionalObject(source, 'cards');
  if (!cardsObj) return null;

  return {
    cards: {
      harvestedKilos: readNumber(cardsObj, 'kilos_cosechados', 0),
      harvestEfficiencyPercent: readNumber(cardsObj, 'eficiencia_cosecha_pct', 0),
      inventoryValue: readNumber(cardsObj, 'valor_inventario', 0),
      criticalStockSupplies: readNumber(cardsObj, 'insumos_stock_critico', 0),
      activityCompletionRatePercent: readNumber(cardsObj, 'tasa_cumplimiento_actividades_pct', 0),
      totalLaborCost: readNumber(cardsObj, 'costo_total_mano_obra', 0),
      activeUsers: readNumber(cardsObj, 'usuarios_activos', 0),
    },
    costDistribution: readUnknownArray(source, 'grafico_circular').map(decodeCostCategory),
    cropYieldSeries: readUnknownArray(source, 'grafico_barras').map(decodeCropYield),
    topConsumedSupplies: readUnknownArray(source, 'tabla').map(decodeTopConsumedSupply),
  };
}

function decodeFieldActivitiesSummary(raw: unknown): FieldActivitiesSummary {
  const data = assertObject(unwrapEnvelope(raw, 'activities summary'), 'activities summary');
  return {
    totalActivities: readNumber(data, 'total_actividades', 0),
    completed: readNumber(data, 'actividades_completadas', readNumber(data, 'completadas', 0)),
    pending: readNumber(data, 'actividades_pendientes', readNumber(data, 'pendientes', 0)),
    completionRatePercent: readNumber(data, 'tasa_cumplimiento_pct', 0),
    accumulatedTotalCost: readNumber(data, 'costo_total_acumulado', 0),
  };
}

function decodeSuppliesSummary(raw: unknown): SuppliesSummary {
  const data = assertObject(unwrapEnvelope(raw, 'supplies summary'), 'supplies summary');
  return {
    totalSupplies: readNumber(data, 'total_insumos', 0),
    totalStockUnits: readNumber(data, 'stock_total_unidades', 0),
    totalInventoryValue: readNumber(data, 'valor_total_inventario', 0),
    criticalStockSupplies: readNumber(data, 'insumos_stock_critico', 0),
  };
}

function decodeActivitiesByType(raw: unknown): ActivityByTypePoint[] {
  const data = unwrapEnvelope(raw, 'activities by type');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'activity by type');
    return {
      activityType: readString(source, 'tipo_actividad'),
      totalCost: readNumber(source, 'costo_total', 0),
      count: readNumber(source, 'total_actividades', readNumber(source, 'cantidad', 0)),
    };
  });
}

function decodeSuppliesByType(raw: unknown): SupplyByTypePoint[] {
  const data = unwrapEnvelope(raw, 'supplies by type');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'supply by type');
    return {
      supplyType: readString(source, 'tipo_insumo'),
      items: readNumber(source, 'total_items', readNumber(source, 'items', 0)),
      stock: readNumber(source, 'stock_acumulado', readNumber(source, 'stock', 0)),
      value: readNumber(source, 'valor_acumulado', readNumber(source, 'valor', 0)),
      valuePercentage: readNumber(source, 'porcentaje_valor', 0),
    };
  });
}

function decodeCriticalStock(raw: unknown): CriticalStockItem[] {
  const data = unwrapEnvelope(raw, 'critical stock');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'critical stock item');
    return {
      supplyId: readString(source, 'id', readString(source, 'id_insumo')),
      name: readString(source, 'nombre'),
      stock: readNumber(source, 'stock', 0),
      unitOfMeasure: readString(source, 'unidad_medida', 'und'),
      supplyType: readString(source, 'tipo_insumo'),
      supplier: readString(source, 'proveedor'),
    };
  });
}

function decodeTopConsumptionList(raw: unknown): TopConsumedSupplyRow[] {
  const data = unwrapEnvelope(raw, 'top consumption');
  if (!Array.isArray(data)) return [];
  return data.map(decodeTopConsumedSupply);
}

function decodeHarvestSummary(raw: unknown): HarvestSummaryAnalytics {
  const data = assertObject(unwrapEnvelope(raw, 'harvest summary'), 'harvest summary');
  return {
    totalHarvests: readNumber(data, 'total_cosechas', 0),
    optimalKilos: readNumber(data, 'kilos_optimos', 0),
    spoilageKilos: readNumber(data, 'kilos_merma', 0),
    totalKilos: readNumber(data, 'kilos_totales', 0),
    spoilageRatePercent: readNumber(data, 'tasa_merma_pct', 0),
    harvestEfficiencyPercent: readNumber(data, 'eficiencia_cosecha_pct', 0),
  };
}

function decodeHarvestQuality(raw: unknown): HarvestQualityPoint[] {
  const data = unwrapEnvelope(raw, 'harvest quality');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'harvest quality');
    return {
      category: readString(source, 'categoria'),
      kilos: readNumber(source, 'kilos', 0),
      percentage: readNumber(source, 'porcentaje', 0),
    };
  });
}

function decodeHarvestByCrop(raw: unknown): CropYieldPoint[] {
  const data = unwrapEnvelope(raw, 'harvest by crop');
  if (!Array.isArray(data)) return [];
  return data.map(decodeCropYield);
}

function decodeWorkforceSummary(raw: unknown): WorkforceSummaryAnalytics {
  const data = assertObject(unwrapEnvelope(raw, 'workforce summary'), 'workforce summary');
  return {
    totalUsers: readNumber(data, 'usuarios_registrados', readNumber(data, 'total_usuarios', 0)),
    activeUsers: readNumber(data, 'usuarios_activos', 0),
    totalAssignments: readNumber(data, 'total_asignaciones', 0),
    totalHoursWorked: readNumber(data, 'horas_trabajadas_totales', readNumber(data, 'horas_totales_trabajadas', 0)),
    totalLaborCost: readNumber(data, 'costo_total_mano_obra', 0),
    averageHourlyRate: readNumber(data, 'costo_promedio_hora', 0),
  };
}

function decodeRoleDistribution(raw: unknown): RoleDistributionPoint[] {
  const data = unwrapEnvelope(raw, 'role distribution');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'role distribution');
    return {
      role: readString(source, 'rol'),
      count: readNumber(source, 'total', readNumber(source, 'cantidad', 0)),
      percentage: readNumber(source, 'porcentaje', 0),
    };
  });
}

function decodeLaborByActivity(raw: unknown): LaborByActivityPoint[] {
  const data = unwrapEnvelope(raw, 'labor by activity');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'labor by activity');
    return {
      activityType: readString(source, 'tipo_actividad'),
      hoursWorked: readNumber(source, 'horas', readNumber(source, 'horas_trabajadas', 0)),
      laborCost: readNumber(source, 'costo', readNumber(source, 'costo_mano_obra', 0)),
    };
  });
}

function decodeWorkerRanking(raw: unknown): WorkerRankingRow[] {
  const data = unwrapEnvelope(raw, 'worker ranking');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'worker ranking');
    return {
      userId: readString(source, 'id_usuario'),
      fullName: readString(source, 'trabajador', readString(source, 'nombre_completo')),
      role: readString(source, 'rol'),
      assignments: readNumber(source, 'asignaciones', 0),
      accumulatedCost: readNumber(source, 'costo_mano_obra', readNumber(source, 'costo_acumulado', 0)),
    };
  });
}

function decodeHarvestMonthly(raw: unknown): HarvestMonthlyPoint[] {
  const data = unwrapEnvelope(raw, 'harvest monthly');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'harvest monthly');
    return {
      period: readString(source, 'periodo'),
      optimalKilos: readNumber(source, 'kilos_optimos', 0),
      spoilageKilos: readNumber(source, 'kilos_merma', 0),
      totalKilos: readNumber(source, 'kilos_totales', 0),
      spoilageRatePercent: readNumber(source, 'tasa_merma_pct', 0),
      totalHarvests: readNumber(source, 'total_cosechas', 0),
    };
  });
}

function decodePlotYield(raw: unknown): PlotYieldPoint[] {
  const data = unwrapEnvelope(raw, 'plot yield');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'plot yield');
    return {
      plotId: readString(source, 'id_parcela'),
      plotName: readString(source, 'parcela'),
      soilType: readString(source, 'tipo_suelo'),
      areaHectares: readNumber(source, 'area_hectareas', 0),
      optimalKilos: readNumber(source, 'kilos_optimos', 0),
      spoilageKilos: readNumber(source, 'kilos_merma', 0),
      totalKilos: readNumber(source, 'kilos_totales', 0),
      yieldKgPerHa: readNumber(source, 'rendimiento_kg_ha', 0),
    };
  });
}

function decodeHarvestBySupervisor(raw: unknown): HarvestSupervisorPoint[] {
  const data = unwrapEnvelope(raw, 'harvest by supervisor');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'harvest by supervisor');
    return {
      supervisor: readString(source, 'responsable'),
      optimalKilos: readNumber(source, 'kilos_optimos', 0),
      spoilageKilos: readNumber(source, 'kilos_merma', 0),
      totalKilos: readNumber(source, 'kilos_totales', 0),
      spoilageRatePercent: readNumber(source, 'tasa_merma_pct', 0),
      totalHarvests: readNumber(source, 'total_cosechas', 0),
    };
  });
}

function decodeWorkforceMonthly(raw: unknown): WorkforceMonthlyPoint[] {
  const data = unwrapEnvelope(raw, 'workforce monthly');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'workforce monthly');
    return {
      label: readString(source, 'periodo', readString(source, 'tipo_actividad')),
      hoursWorked: readNumber(source, 'horas', 0),
      laborCost: readNumber(source, 'costo', 0),
      assignments: readNumber(source, 'asignaciones', 0),
      averageHourlyRate: readNumber(source, 'costo_promedio_hora', 0),
    };
  });
}

function decodePlotsBySoil(raw: unknown): PlotBySoilPoint[] {
  const data = unwrapEnvelope(raw, 'plots by soil');
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    const source = assertObject(entry, 'plots by soil');
    return {
      soilType: readString(source, 'tipo_suelo'),
      totalPlots: readNumber(source, 'total_parcelas', 0),
      inUsePlots: readNumber(source, 'en_uso', 0),
      hectares: readNumber(source, 'hectareas', 0),
      hectaresPercentage: readNumber(source, 'porcentaje_hectareas', 0),
      estimatedYieldKg: readNumber(source, 'produccion_estimada_kg', 0),
    };
  });
}

// Errors are propagated so the dashboard can tell a failed section apart from an empty one.
export const analyticsService = {
  getGeneralDashboard(signal?: AbortSignal): Promise<GeneralDashboardAnalytics | null> {
    return http.getAnalytics<GeneralDashboardAnalytics | null>(
      '/dashboard/general',
      decodeGeneralDashboard,
      { signal },
    );
  },

  async getFieldOperations(
    signal?: AbortSignal,
    filters?: Partial<FieldOperationsFilters>,
  ): Promise<FieldOperationsAnalytics> {
    const activityParams = {
      fecha_inicio: filters?.startDate,
      fecha_fin: filters?.endDate,
      tipo_actividad: filters?.activityType,
      completado: filters?.completed,
    };
    const [activities, supplies, activitiesByType, suppliesByType, criticalStock, topConsumption] =
      await Promise.all([
        http.getAnalytics(
          withQuery('/campo/actividades/resumen', activityParams),
          decodeFieldActivitiesSummary,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/campo/insumos/resumen', {
            tipo_insumo: filters?.supplyType,
            limite: filters?.stockLimit,
          }),
          decodeSuppliesSummary,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/campo/actividades/por-tipo', { ...activityParams, top: filters?.top }),
          decodeActivitiesByType,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/campo/insumos/por-tipo', {
            tipo_insumo: filters?.supplyType,
            top: filters?.top,
          }),
          decodeSuppliesByType,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/campo/insumos/stock-critico', {
            tipo_insumo: filters?.supplyType,
            limite: filters?.stockLimit,
            top: filters?.top,
          }),
          decodeCriticalStock,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/campo/insumos/consumo', {
            tipo_actividad: filters?.activityType,
            top: filters?.top,
          }),
          decodeTopConsumptionList,
          { signal },
        ),
      ]);
    return { activities, supplies, activitiesByType, suppliesByType, criticalStock, topConsumption };
  },

  async getHarvestOperations(
    signal?: AbortSignal,
    filters?: Partial<HarvestFilters>,
  ): Promise<HarvestOperationsAnalytics> {
    const commonParams = {
      fecha_inicio: filters?.startDate,
      fecha_fin: filters?.endDate,
      cultivo: filters?.crop,
      responsable: filters?.supervisor,
    };
    const topParams = { ...commonParams, top: filters?.top };

    const [summary, qualityBreakdown, byCrop, monthlySeries, yieldByPlot, bySupervisor] =
      await Promise.all([
        http.getAnalytics(withQuery('/cosechas/resumen', commonParams), decodeHarvestSummary, { signal }),
        http.getAnalytics(withQuery('/cosechas/calidad', commonParams), decodeHarvestQuality, { signal }),
        http.getAnalytics(withQuery('/cosechas/por-cultivo', topParams), decodeHarvestByCrop, { signal }),
        http.getAnalytics(withQuery('/cosechas/mensual', commonParams), decodeHarvestMonthly, { signal }),
        http.getAnalytics(withQuery('/cosechas/rendimiento-parcela', topParams), decodePlotYield, { signal }),
        http.getAnalytics(withQuery('/cosechas/por-responsable', topParams), decodeHarvestBySupervisor, { signal }),
      ]);
    return { summary, qualityBreakdown, byCrop, monthlySeries, yieldByPlot, bySupervisor };
  },

  async getWorkforceAnalytics(
    signal?: AbortSignal,
    filters?: Partial<WorkforceFilters>,
  ): Promise<WorkforceAnalytics> {
    const baseParams = {
      fecha_inicio: filters?.startDate,
      fecha_fin: filters?.endDate,
      tipo_actividad: filters?.activityType,
    };
    const [summary, byRole, laborByActivity, workerRanking, monthlyEvolution, plotsBySoil] =
      await Promise.all([
        http.getAnalytics(withQuery('/personal/resumen', baseParams), decodeWorkforceSummary, { signal }),
        http.getAnalytics(
          withQuery('/personal/por-rol', { estado: filters?.activeStatus }),
          decodeRoleDistribution,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/personal/mano-obra-por-actividad', { ...baseParams, top: filters?.top }),
          decodeLaborByActivity,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/personal/ranking-trabajadores', {
            ...baseParams,
            rol: filters?.role,
            top: filters?.top,
          }),
          decodeWorkerRanking,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/personal/mensual', {
            ...baseParams,
            agrupar_por: filters?.groupBy,
          }),
          decodeWorkforceMonthly,
          { signal },
        ),
        http.getAnalytics(
          withQuery('/personal/parcelas-por-suelo', {
            en_uso: filters?.plotsInUse,
            top: filters?.top,
          }),
          decodePlotsBySoil,
          { signal },
        ),
      ]);
    return { summary, byRole, laborByActivity, workerRanking, monthlyEvolution, plotsBySoil };
  },
};
