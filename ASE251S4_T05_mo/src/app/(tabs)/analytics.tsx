import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppButton, AppIcon, SurfaceCard } from '../../components/common';
import {
  BarChart,
  DataTable,
  DonutChart,
  ErrorBanner,
  KpiCard,
  LoadingSpinner,
  SectionTitle,
} from '../../components/ui';
import { COLORS, RADIUS } from '../../constants';
import {
  AnalyticsService,
  type MobileFieldAnalytics,
  type MobileGeneralAnalytics,
  type MobileHarvestAnalytics,
  type MobileWorkforceAnalytics,
} from '../../services/analytics.service';

type AnalyticsTab = 'general' | 'field' | 'harvest' | 'workforce';

const SECTION_TABS: ReadonlyArray<{ key: AnalyticsTab; label: string }> = [
  { key: 'general', label: 'General' },
  { key: 'field', label: 'Campo' },
  { key: 'harvest', label: 'Cosechas' },
  { key: 'workforce', label: 'Personal' },
];

const SUPPLY_FILTERS = ['', 'FERTILIZANTE', 'FUNGICIDA', 'PESTICIDA', 'HERBICIDA', 'SEMILLA'];
const ROLE_FILTERS = ['', 'ADMIN', 'SUPERVISOR', 'AGRONOMO', 'TECNICO', 'OPERARIO'];

function compactMoney(amount: number): string {
  if (amount >= 1_000_000) return `S/ ${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 10_000) return `S/ ${(amount / 1_000).toFixed(1)}K`;
  return `S/ ${amount.toLocaleString('es-PE', { maximumFractionDigits: 0 })}`;
}

function compactKilos(kg: number): string {
  if (kg >= 1_000) return `${(kg / 1_000).toFixed(1)} tn`;
  return `${Math.round(kg)} kg`;
}

function FilterChipRow({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {options.map((opt) => {
          const active = selected === opt.value;
          return (
            <Pressable
              key={opt.value || 'all'}
              onPress={() => onSelect(opt.value)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function AnalyticsTabScreen() {
  const [tab, setTab] = useState<AnalyticsTab>('general');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [general, setGeneral] = useState<MobileGeneralAnalytics | null>(null);
  const [field, setField] = useState<MobileFieldAnalytics | null>(null);
  const [harvest, setHarvest] = useState<MobileHarvestAnalytics | null>(null);
  const [workforce, setWorkforce] = useState<MobileWorkforceAnalytics | null>(null);

  // Dynamic filters matching Backend 2 query parameters
  const [supplyType, setSupplyType] = useState('');
  const [stockLimit, setStockLimit] = useState('20');
  const [completedFilter, setCompletedFilter] = useState('');
  const [cropFilter, setCropFilter] = useState('');
  const [supervisorFilter, setSupervisorFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [groupBy, setGroupBy] = useState<'mes' | 'actividad'>('mes');
  const [topFilter, setTopFilter] = useState('6');
  const [reloadTick, setReloadTick] = useState(0);

  const loadActiveSection = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'general') {
        setGeneral(await AnalyticsService.getGeneral(signal));
      } else if (tab === 'field') {
        setField(
          await AnalyticsService.getFieldOperations(
            { tipoInsumo: supplyType, limite: stockLimit, completado: completedFilter, top: topFilter },
            signal,
          ),
        );
      } else if (tab === 'harvest') {
        setHarvest(
          await AnalyticsService.getHarvests(
            { cultivo: cropFilter, responsable: supervisorFilter, top: topFilter },
            signal,
          ),
        );
      } else {
        setWorkforce(
          await AnalyticsService.getWorkforce(
            { rol: roleFilter, agruparPor: groupBy, top: topFilter },
            signal,
          ),
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'No se pudo conectar con Backend Analítico');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [tab, supplyType, stockLimit, completedFilter, cropFilter, supervisorFilter, roleFilter, groupBy, topFilter]);

  useEffect(() => {
    const controller = new AbortController();
    void loadActiveSection(controller.signal);
    return () => controller.abort();
  }, [loadActiveSection, reloadTick]);

  return (
    <View style={styles.screen}>
      <View style={styles.segmentWrap}>
        <View style={styles.segmentBar}>
          {SECTION_TABS.map((item) => {
            const active = tab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setTab(item.key)}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => setReloadTick((n) => n + 1)}
            tintColor={COLORS.primary}
          />
        }
      >
        {tab === 'field' && (
          <SurfaceCard style={styles.filterCard}>
            <View style={styles.filterHeader}>
              <AppIcon name="options-outline" size={16} color={COLORS.primaryDark} />
              <Text style={styles.filterTitle}>Filtros Dinámicos (Backend 2)</Text>
            </View>
            <FilterChipRow
              label="Categoría de Insumo"
              selected={supplyType}
              onSelect={setSupplyType}
              options={SUPPLY_FILTERS.map((v) => ({ value: v, label: v || 'Todas' }))}
            />
            <FilterChipRow
              label="Umbral Stock Crítico"
              selected={stockLimit}
              onSelect={setStockLimit}
              options={[
                { value: '10', label: '≤ 10' },
                { value: '20', label: '≤ 20' },
                { value: '50', label: '≤ 50' },
                { value: '100', label: '≤ 100' },
              ]}
            />
            <FilterChipRow
              label="Estado de Labores"
              selected={completedFilter}
              onSelect={setCompletedFilter}
              options={[
                { value: '', label: 'Todas' },
                { value: 'true', label: 'Completadas' },
                { value: 'false', label: 'Pendientes' },
              ]}
            />
          </SurfaceCard>
        )}

        {tab === 'harvest' && (
          <SurfaceCard style={styles.filterCard}>
            <View style={styles.filterHeader}>
              <AppIcon name="options-outline" size={16} color={COLORS.primaryDark} />
              <Text style={styles.filterTitle}>Filtros Dinámicos · Cosechas</Text>
            </View>
            <View style={styles.inputRow}>
              <TextInput
                value={cropFilter}
                onChangeText={setCropFilter}
                placeholder="Cultivo (ej. Palta)"
                placeholderTextColor={COLORS.placeholder}
                style={styles.filterInput}
              />
              <TextInput
                value={supervisorFilter}
                onChangeText={setSupervisorFilter}
                placeholder="Responsable (ej. Hugo)"
                placeholderTextColor={COLORS.placeholder}
                style={styles.filterInput}
              />
            </View>
            <FilterChipRow
              label="Límite Top"
              selected={topFilter}
              onSelect={setTopFilter}
              options={[
                { value: '5', label: 'Top 5' },
                { value: '6', label: 'Top 6' },
                { value: '10', label: 'Top 10' },
              ]}
            />
          </SurfaceCard>
        )}

        {tab === 'workforce' && (
          <SurfaceCard style={styles.filterCard}>
            <View style={styles.filterHeader}>
              <AppIcon name="options-outline" size={16} color={COLORS.primaryDark} />
              <Text style={styles.filterTitle}>Filtros Dinámicos · Personal</Text>
            </View>
            <FilterChipRow
              label="Rol en Ranking"
              selected={roleFilter}
              onSelect={setRoleFilter}
              options={ROLE_FILTERS.map((v) => ({ value: v, label: v || 'Todos' }))}
            />
            <FilterChipRow
              label="Agrupar Evolución"
              selected={groupBy}
              onSelect={(v) => setGroupBy(v as 'mes' | 'actividad')}
              options={[
                { value: 'mes', label: 'Por Mes' },
                { value: 'actividad', label: 'Por Actividad' },
              ]}
            />
          </SurfaceCard>
        )}

        {error ? (
          <View style={styles.errorBox}>
            <ErrorBanner message={error} />
            <AppButton compact title="Reintentar" onPress={() => setReloadTick((n) => n + 1)} />
          </View>
        ) : null}

        {loading && !general && !field && !harvest && !workforce ? <LoadingSpinner /> : null}

        {tab === 'general' && general && (
          <View style={styles.sectionStack}>
            <View style={styles.kpiGrid}>
              <KpiCard
                icon="leaf-outline"
                label="Producción Cosechada"
                value={compactKilos(general.cards.kilosCosechados)}
                caption={`${general.cards.eficienciaPct.toFixed(1)}% eficiencia`}
              />
              <KpiCard
                icon="cube-outline"
                label="Valor Inventario"
                value={compactMoney(general.cards.valorInventario)}
                caption={`${general.cards.stockCritico} en stock crítico`}
                accentColor={COLORS.info}
                accentBg={COLORS.infoSoft}
              />
              <KpiCard
                icon="people-outline"
                label="Mano de Obra"
                value={compactMoney(general.cards.costoManoObra)}
                caption={`${general.cards.usuariosActivos} activos`}
                accentColor={COLORS.indigo}
                accentBg={COLORS.indigoSoft}
              />
              <KpiCard
                icon="checkmark-done-outline"
                label="Cumplimiento"
                value={`${general.cards.cumplimientoPct.toFixed(1)}%`}
                caption="Labores ejecutadas"
                accentColor={COLORS.warningDark}
                accentBg={COLORS.warningSoft}
              />
            </View>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Estructura de Costos Operativos</SectionTitle>
              <DonutChart
                data={general.costDistribution.map((c) => ({
                  id: c.categoria,
                  label: c.categoria,
                  value: c.monto,
                  hint: compactMoney(c.monto),
                }))}
                centerLabel="Total"
                centerValue={compactMoney(general.costDistribution.reduce((s, c) => s + c.monto, 0))}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Cosecha Óptima por Cultivo</SectionTitle>
              <BarChart
                data={general.cropYieldSeries.map((c) => ({
                  id: c.cultivo,
                  label: c.cultivo,
                  value: c.kilosOptimos,
                  hint: `Merma: ${compactKilos(c.kilosMerma)}`,
                }))}
                formatValue={compactKilos}
              />
            </SurfaceCard>

            {general.monthlyHarvests.length > 0 && (
              <SurfaceCard style={styles.cardBlock}>
                <SectionTitle>Evolución Mensual de Cosechas</SectionTitle>
                <BarChart
                  data={general.monthlyHarvests.map((m) => ({
                    id: m.periodo,
                    label: m.periodo,
                    value: m.kilosOptimos,
                    hint: `Merma ${m.tasaMermaPct.toFixed(1)}%`,
                  }))}
                  formatValue={compactKilos}
                />
              </SurfaceCard>
            )}
          </View>
        )}

        {tab === 'field' && field && (
          <View style={styles.sectionStack}>
            <View style={styles.kpiGrid}>
              <KpiCard
                icon="construct-outline"
                label="Labores Campo"
                value={String(field.activities.total)}
                caption={`${field.activities.cumplimientoPct.toFixed(1)}% cumplidas`}
              />
              <KpiCard
                icon="cash-outline"
                label="Costo Labores"
                value={compactMoney(field.activities.costoTotal)}
                accentColor={COLORS.info}
                accentBg={COLORS.infoSoft}
              />
              <KpiCard
                icon="cube-outline"
                label="Inventario"
                value={compactMoney(field.supplies.valorInventario)}
                caption={`${field.supplies.total} insumos`}
                accentColor={COLORS.indigo}
                accentBg={COLORS.indigoSoft}
              />
              <KpiCard
                icon="alert-circle-outline"
                label="Stock Crítico"
                value={String(field.supplies.stockCritico)}
                caption={`≤ ${stockLimit} unid.`}
                accentColor={COLORS.danger}
                accentBg={COLORS.dangerSoft}
              />
            </View>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Valor por Categoría de Insumo</SectionTitle>
              <DonutChart
                data={field.suppliesByType.map((s) => ({
                  id: s.tipo,
                  label: s.tipo,
                  value: s.valor,
                  hint: `${s.items} ítems · ${compactMoney(s.valor)}`,
                }))}
                centerLabel="Bodega"
                centerValue={compactMoney(field.supplies.valorInventario)}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Costo por Tipo de Labor</SectionTitle>
              <BarChart
                data={field.activitiesByType.map((a) => ({
                  id: a.tipo,
                  label: a.tipo,
                  value: a.costo,
                  hint: `${a.cantidad} ejecuciones`,
                }))}
                formatValue={compactMoney}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Top Consumo en Campo</SectionTitle>
              <BarChart
                data={field.topConsumption.map((c) => ({
                  id: c.id,
                  label: c.nombre,
                  value: c.gasto,
                  hint: `${c.cantidad} aplicadas · stock ${c.stock}`,
                }))}
                formatValue={compactMoney}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Alertas Stock Crítico (≤ {stockLimit})</SectionTitle>
              <DataTable
                columns={['Insumo', 'Categoría', 'Stock']}
                rows={field.criticalStock.map((c) => ({
                  id: c.id,
                  cells: [c.nombre, c.categoria, `${c.stock} ${c.unidad}`],
                }))}
              />
            </SurfaceCard>
          </View>
        )}

        {tab === 'harvest' && harvest && (
          <View style={styles.sectionStack}>
            <View style={styles.kpiGrid}>
              <KpiCard
                icon="scale-outline"
                label="Kilos Totales"
                value={compactKilos(harvest.summary.totalKilos)}
                caption={`${harvest.summary.totalCosechas} partidas`}
              />
              <KpiCard
                icon="checkmark-circle-outline"
                label="Calidad Óptima"
                value={compactKilos(harvest.summary.optimos)}
                accentColor={COLORS.primaryDark}
                accentBg={COLORS.primarySoft}
              />
              <KpiCard
                icon="warning-outline"
                label="Merma"
                value={compactKilos(harvest.summary.merma)}
                caption={`${harvest.summary.mermaPct.toFixed(1)}% tasa`}
                accentColor={COLORS.danger}
                accentBg={COLORS.dangerSoft}
              />
              <KpiCard
                icon="trending-up-outline"
                label="Eficiencia"
                value={`${harvest.summary.eficienciaPct.toFixed(1)}%`}
                accentColor={COLORS.info}
                accentBg={COLORS.infoSoft}
              />
            </View>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Clasificación de Calidad</SectionTitle>
              <DonutChart
                data={harvest.quality.map((q) => ({
                  id: q.categoria,
                  label: q.categoria,
                  value: q.kilos,
                  hint: compactKilos(q.kilos),
                }))}
                centerLabel="Eficiencia"
                centerValue={`${harvest.summary.eficienciaPct.toFixed(1)}%`}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Cosecha por Cultivo</SectionTitle>
              <BarChart
                data={harvest.byCrop.map((c) => ({
                  id: c.cultivo,
                  label: c.cultivo,
                  value: c.optimos,
                  hint: `Merma: ${compactKilos(c.merma)}`,
                }))}
                formatValue={compactKilos}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Desempeño por Responsable</SectionTitle>
              <BarChart
                data={harvest.bySupervisor.map((s) => ({
                  id: s.responsable,
                  label: s.responsable,
                  value: s.optimos,
                  hint: `${s.cosechas} cosechas · merma ${s.mermaPct.toFixed(1)}%`,
                }))}
                formatValue={compactKilos}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Rendimiento por Parcela (kg/ha)</SectionTitle>
              <DataTable
                columns={['Parcela', 'Área', 'kg/ha']}
                rows={harvest.yieldByPlot.map((p) => ({
                  id: p.id,
                  cells: [p.parcela, `${p.area.toFixed(1)} ha`, p.rendimientoKgHa.toFixed(0)],
                }))}
              />
            </SurfaceCard>
          </View>
        )}

        {tab === 'workforce' && workforce && (
          <View style={styles.sectionStack}>
            <View style={styles.kpiGrid}>
              <KpiCard
                icon="people-outline"
                label="Personal Activo"
                value={String(workforce.summary.activos)}
                caption={`de ${workforce.summary.totalUsuarios} reg.`}
                accentColor={COLORS.indigo}
                accentBg={COLORS.indigoSoft}
              />
              <KpiCard
                icon="layers-outline"
                label="Asignaciones"
                value={String(workforce.summary.asignaciones)}
                accentColor={COLORS.info}
                accentBg={COLORS.infoSoft}
              />
              <KpiCard
                icon="cash-outline"
                label="Costo Laboral"
                value={compactMoney(workforce.summary.costo)}
                caption={`${workforce.summary.horas.toFixed(0)} hrs`}
              />
              <KpiCard
                icon="time-outline"
                label="Tarifa / Hora"
                value={`S/ ${workforce.summary.tarifaHora.toFixed(2)}`}
                accentColor={COLORS.warningDark}
                accentBg={COLORS.warningSoft}
              />
            </View>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Distribución por Rol</SectionTitle>
              <DonutChart
                data={workforce.byRole.map((r) => ({
                  id: r.rol,
                  label: r.rol,
                  value: r.total,
                  hint: `${r.total} personas`,
                }))}
                centerLabel="Activos"
                centerValue={String(workforce.byRole.reduce((s, r) => s + r.total, 0))}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>
                Evolución Mano de Obra ({groupBy === 'actividad' ? 'Por Actividad' : 'Mensual'})
              </SectionTitle>
              <BarChart
                data={workforce.monthly.map((m) => ({
                  id: m.label,
                  label: m.label,
                  value: m.costo,
                  hint: `${m.horas.toFixed(0)} hrs · ${m.asignaciones} asig.`,
                }))}
                formatValue={compactMoney}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Parcelas por Tipo de Suelo</SectionTitle>
              <DonutChart
                data={workforce.plotsBySoil.map((s) => ({
                  id: s.tipoSuelo,
                  label: s.tipoSuelo,
                  value: s.hectareas,
                  hint: `${s.hectareas.toFixed(1)} ha (${s.enUso}/${s.total} uso)`,
                }))}
                centerLabel="Hectáreas"
                centerValue={`${workforce.plotsBySoil.reduce((s, p) => s + p.hectareas, 0).toFixed(0)} ha`}
              />
            </SurfaceCard>

            <SurfaceCard style={styles.cardBlock}>
              <SectionTitle>Ranking de Colaboradores</SectionTitle>
              <DataTable
                columns={['Colaborador', 'Rol', 'Costo']}
                rows={workforce.ranking.map((w) => ({
                  id: w.id,
                  cells: [w.trabajador, w.rol, compactMoney(w.costo)],
                }))}
              />
            </SurfaceCard>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  segmentWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segmentBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: COLORS.earthDarkest },
  segmentText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  segmentTextActive: { color: COLORS.white },
  scrollContent: { padding: 14, gap: 14, paddingBottom: 32 },
  filterCard: { gap: 10, padding: 12 },
  filterHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  filterGroup: { gap: 5 },
  filterLabel: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  chipRow: { flexDirection: 'row', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  chipTextActive: { color: COLORS.primaryDark },
  inputRow: { flexDirection: 'row', gap: 8 },
  filterInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: COLORS.text,
  },
  errorBox: { gap: 8 },
  sectionStack: { gap: 14 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cardBlock: { gap: 10 },
});
