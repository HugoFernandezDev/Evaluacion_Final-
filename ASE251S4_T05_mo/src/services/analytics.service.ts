import { ANALYTICS_URL } from '../constants';

export interface MobileGeneralAnalytics {
  cards: {
    kilosCosechados: number;
    eficienciaPct: number;
    valorInventario: number;
    stockCritico: number;
    cumplimientoPct: number;
    costoManoObra: number;
    usuariosActivos: number;
  };
  costDistribution: Array<{ categoria: string; monto: number }>;
  cropYieldSeries: Array<{ cultivo: string; kilosOptimos: number; kilosMerma: number }>;
  monthlyHarvests: Array<{ periodo: string; kilosOptimos: number; kilosTotales: number; tasaMermaPct: number }>;
  plotsBySoil: Array<{ tipoSuelo: string; hectareas: number; porcentaje: number; enUso: number; total: number }>;
}

export interface MobileFieldAnalytics {
  activities: { total: number; completadas: number; cumplimientoPct: number; costoTotal: number };
  supplies: { total: number; valorInventario: number; stockCritico: number };
  activitiesByType: Array<{ tipo: string; costo: number; cantidad: number }>;
  suppliesByType: Array<{ tipo: string; valor: number; porcentaje: number; items: number }>;
  topConsumption: Array<{ id: string; nombre: string; cantidad: number; gasto: number; stock: number }>;
  criticalStock: Array<{ id: string; nombre: string; stock: number; unidad: string; categoria: string }>;
}

export interface MobileHarvestAnalytics {
  summary: { totalKilos: number; optimos: number; merma: number; mermaPct: number; eficienciaPct: number; totalCosechas: number };
  quality: Array<{ categoria: string; kilos: number; porcentaje: number }>;
  byCrop: Array<{ cultivo: string; optimos: number; merma: number }>;
  monthly: Array<{ periodo: string; optimos: number; totales: number; mermaPct: number }>;
  bySupervisor: Array<{ responsable: string; optimos: number; cosechas: number; mermaPct: number }>;
  yieldByPlot: Array<{ id: string; parcela: string; suelo: string; area: number; rendimientoKgHa: number }>;
}

export interface MobileWorkforceAnalytics {
  summary: { totalUsuarios: number; activos: number; asignaciones: number; horas: number; costo: number; tarifaHora: number };
  byRole: Array<{ rol: string; total: number; porcentaje: number }>;
  laborByActivity: Array<{ tipo: string; costo: number; horas: number }>;
  monthly: Array<{ label: string; costo: number; horas: number; asignaciones: number }>;
  plotsBySoil: Array<{ tipoSuelo: string; hectareas: number; porcentaje: number; enUso: number; total: number }>;
  ranking: Array<{ id: string; trabajador: string; rol: string; asignaciones: number; costo: number }>;
}

function buildUrl(path: string, params?: Record<string, string | undefined>): string {
  const base = ANALYTICS_URL.replace(/\/$/, '');
  const query = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      const trimmed = val?.trim();
      if (trimmed) query.set(key, trimmed);
    });
  }
  const qs = query.toString();
  return `${base}${path}${qs ? `?${qs}` : ''}`;
}

async function fetchJson<T>(path: string, params?: Record<string, string | undefined>, signal?: AbortSignal): Promise<T> {
  const response = await fetch(buildUrl(path, params), { signal });
  if (!response.ok) {
    throw new Error(`Error analítico HTTP ${response.status}`);
  }
  const envelope = (await response.json()) as { data?: T };
  return (envelope.data ?? envelope) as T;
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);
const str = (v: unknown, fallback = '—') => (typeof v === 'string' && v.trim() ? v.trim() : fallback);

export const AnalyticsService = {
  async getGeneral(signal?: AbortSignal): Promise<MobileGeneralAnalytics> {
    const [general, monthlyRaw, soilRaw] = await Promise.all([
      fetchJson<Record<string, unknown>>('/dashboard/general', undefined, signal),
      fetchJson<Array<Record<string, unknown>>>('/cosechas/mensual', undefined, signal).catch(() => []),
      fetchJson<Array<Record<string, unknown>>>('/personal/parcelas-por-suelo', undefined, signal).catch(() => []),
    ]);

    const cards = (general.cards as Record<string, unknown>) ?? {};
    const circular = Array.isArray(general.grafico_circular) ? (general.grafico_circular as Array<Record<string, unknown>>) : [];
    const barras = Array.isArray(general.grafico_barras) ? (general.grafico_barras as Array<Record<string, unknown>>) : [];

    return {
      cards: {
        kilosCosechados: num(cards.kilos_cosechados),
        eficienciaPct: num(cards.eficiencia_cosecha_pct),
        valorInventario: num(cards.valor_inventario),
        stockCritico: num(cards.insumos_stock_critico),
        cumplimientoPct: num(cards.tasa_cumplimiento_actividades_pct),
        costoManoObra: num(cards.costo_total_mano_obra),
        usuariosActivos: num(cards.usuarios_activos),
      },
      costDistribution: circular.map((r) => ({ categoria: str(r.categoria), monto: num(r.monto) })),
      cropYieldSeries: barras.map((r) => ({
        cultivo: str(r.cultivo),
        kilosOptimos: num(r.kilos_optimos),
        kilosMerma: num(r.kilos_merma),
      })),
      monthlyHarvests: monthlyRaw.map((r) => ({
        periodo: str(r.periodo),
        kilosOptimos: num(r.kilos_optimos),
        kilosTotales: num(r.kilos_totales),
        tasaMermaPct: num(r.tasa_merma_pct),
      })),
      plotsBySoil: soilRaw.map((r) => ({
        tipoSuelo: str(r.tipo_suelo),
        hectareas: num(r.hectareas),
        porcentaje: num(r.porcentaje_hectareas),
        enUso: num(r.en_uso),
        total: num(r.total_parcelas),
      })),
    };
  },

  async getFieldOperations(
    filters: { tipoActividad?: string; completado?: string; tipoInsumo?: string; limite?: string; top?: string },
    signal?: AbortSignal,
  ): Promise<MobileFieldAnalytics> {
    const [actRes, supRes, actByType, supByType, critRaw, consRaw] = await Promise.all([
      fetchJson<Record<string, unknown>>('/campo/actividades/resumen', {
        tipo_actividad: filters.tipoActividad,
        completado: filters.completado,
      }, signal),
      fetchJson<Record<string, unknown>>('/campo/insumos/resumen', {
        tipo_insumo: filters.tipoInsumo,
        limite: filters.limite,
      }, signal),
      fetchJson<Array<Record<string, unknown>>>('/campo/actividades/por-tipo', {
        tipo_actividad: filters.tipoActividad,
        completado: filters.completado,
        top: filters.top,
      }, signal),
      fetchJson<Array<Record<string, unknown>>>('/campo/insumos/por-tipo', {
        tipo_insumo: filters.tipoInsumo,
        top: filters.top,
      }, signal),
      fetchJson<Array<Record<string, unknown>>>('/campo/insumos/stock-critico', {
        tipo_insumo: filters.tipoInsumo,
        limite: filters.limite,
        top: filters.top,
      }, signal),
      fetchJson<Array<Record<string, unknown>>>('/campo/insumos/consumo', {
        tipo_actividad: filters.tipoActividad,
        top: filters.top || '8',
      }, signal),
    ]);

    return {
      activities: {
        total: num(actRes.total_actividades),
        completadas: num(actRes.actividades_completadas ?? actRes.completadas),
        cumplimientoPct: num(actRes.tasa_cumplimiento_pct),
        costoTotal: num(actRes.costo_total_acumulado),
      },
      supplies: {
        total: num(supRes.total_insumos),
        valorInventario: num(supRes.valor_total_inventario),
        stockCritico: num(supRes.insumos_stock_critico),
      },
      activitiesByType: actByType.map((r) => ({
        tipo: str(r.tipo_actividad),
        costo: num(r.costo_total),
        cantidad: num(r.total_actividades ?? r.cantidad),
      })),
      suppliesByType: supByType.map((r) => ({
        tipo: str(r.tipo_insumo),
        valor: num(r.valor_acumulado ?? r.valor),
        porcentaje: num(r.porcentaje_valor),
        items: num(r.total_items ?? r.items),
      })),
      topConsumption: consRaw.map((r) => ({
        id: str(r.id_insumo),
        nombre: str(r.nombre),
        cantidad: num(r.cantidad_consumida),
        gasto: num(r.gasto_total),
        stock: num(r.stock ?? r.stock_actual),
      })),
      criticalStock: critRaw.map((r) => ({
        id: str(r.id ?? r.id_insumo),
        nombre: str(r.nombre),
        stock: num(r.stock),
        unidad: str(r.unidad_medida, 'und'),
        categoria: str(r.tipo_insumo),
      })),
    };
  },

  async getHarvests(
    filters: { cultivo?: string; responsable?: string; top?: string },
    signal?: AbortSignal,
  ): Promise<MobileHarvestAnalytics> {
    const base = { cultivo: filters.cultivo, responsable: filters.responsable };
    const topParams = { ...base, top: filters.top };
    const [sum, qual, crop, monthly, sup, plot] = await Promise.all([
      fetchJson<Record<string, unknown>>('/cosechas/resumen', base, signal),
      fetchJson<Array<Record<string, unknown>>>('/cosechas/calidad', base, signal),
      fetchJson<Array<Record<string, unknown>>>('/cosechas/por-cultivo', topParams, signal),
      fetchJson<Array<Record<string, unknown>>>('/cosechas/mensual', base, signal),
      fetchJson<Array<Record<string, unknown>>>('/cosechas/por-responsable', topParams, signal),
      fetchJson<Array<Record<string, unknown>>>('/cosechas/rendimiento-parcela', topParams, signal),
    ]);

    return {
      summary: {
        totalKilos: num(sum.kilos_totales),
        optimos: num(sum.kilos_optimos),
        merma: num(sum.kilos_merma),
        mermaPct: num(sum.tasa_merma_pct),
        eficienciaPct: num(sum.eficiencia_cosecha_pct),
        totalCosechas: num(sum.total_cosechas),
      },
      quality: qual.map((r) => ({
        categoria: str(r.categoria),
        kilos: num(r.kilos),
        porcentaje: num(r.porcentaje),
      })),
      byCrop: crop.map((r) => ({
        cultivo: str(r.cultivo),
        optimos: num(r.kilos_optimos),
        merma: num(r.kilos_merma),
      })),
      monthly: monthly.map((r) => ({
        periodo: str(r.periodo),
        optimos: num(r.kilos_optimos),
        totales: num(r.kilos_totales),
        mermaPct: num(r.tasa_merma_pct),
      })),
      bySupervisor: sup.map((r) => ({
        responsable: str(r.responsable),
        optimos: num(r.kilos_optimos),
        cosechas: num(r.total_cosechas),
        mermaPct: num(r.tasa_merma_pct),
      })),
      yieldByPlot: plot.map((r) => ({
        id: str(r.id_parcela),
        parcela: str(r.parcela),
        suelo: str(r.tipo_suelo),
        area: num(r.area_hectareas),
        rendimientoKgHa: num(r.rendimiento_kg_ha),
      })),
    };
  },

  async getWorkforce(
    filters: { rol?: string; estado?: string; agruparPor?: 'mes' | 'actividad'; enUso?: string; top?: string },
    signal?: AbortSignal,
  ): Promise<MobileWorkforceAnalytics> {
    const [sum, roles, labor, ranking, monthly, soil] = await Promise.all([
      fetchJson<Record<string, unknown>>('/personal/resumen', undefined, signal),
      fetchJson<Array<Record<string, unknown>>>('/personal/por-rol', { estado: filters.estado }, signal),
      fetchJson<Array<Record<string, unknown>>>('/personal/mano-obra-por-actividad', { top: filters.top }, signal),
      fetchJson<Array<Record<string, unknown>>>('/personal/ranking-trabajadores', {
        rol: filters.rol,
        top: filters.top || '8',
      }, signal),
      fetchJson<Array<Record<string, unknown>>>('/personal/mensual', {
        agrupar_por: filters.agruparPor || 'mes',
      }, signal),
      fetchJson<Array<Record<string, unknown>>>('/personal/parcelas-por-suelo', {
        en_uso: filters.enUso,
        top: filters.top,
      }, signal),
    ]);

    return {
      summary: {
        totalUsuarios: num(sum.usuarios_registrados ?? sum.total_usuarios),
        activos: num(sum.usuarios_activos),
        asignaciones: num(sum.total_asignaciones),
        horas: num(sum.horas_trabajadas_totales ?? sum.horas_totales_trabajadas),
        costo: num(sum.costo_total_mano_obra),
        tarifaHora: num(sum.costo_promedio_hora),
      },
      byRole: roles.map((r) => ({
        rol: str(r.rol),
        total: num(r.total ?? r.cantidad),
        porcentaje: num(r.porcentaje),
      })),
      laborByActivity: labor.map((r) => ({
        tipo: str(r.tipo_actividad),
        costo: num(r.costo ?? r.costo_mano_obra),
        horas: num(r.horas ?? r.horas_trabajadas),
      })),
      monthly: monthly.map((r) => ({
        label: str(r.periodo ?? r.tipo_actividad),
        costo: num(r.costo),
        horas: num(r.horas),
        asignaciones: num(r.asignaciones),
      })),
      plotsBySoil: soil.map((r) => ({
        tipoSuelo: str(r.tipo_suelo),
        hectareas: num(r.hectareas),
        porcentaje: num(r.porcentaje_hectareas),
        enUso: num(r.en_uso),
        total: num(r.total_parcelas),
      })),
      ranking: ranking.map((r) => ({
        id: str(r.id_usuario),
        trabajador: str(r.trabajador ?? r.nombre_completo),
        rol: str(r.rol),
        asignaciones: num(r.asignaciones),
        costo: num(r.costo_mano_obra ?? r.costo_acumulado),
      })),
    };
  },
};
