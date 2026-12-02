import React from 'react';
import { AlertTriangle, Calendar, CheckCircle2, Filter, MapPin, RotateCcw, Scale, TrendingUp, Users } from 'lucide-react';
import { formatKilos, formatNumber, formatPercent } from '../../../shared/utils/formatters';
import type { HarvestFilters, HarvestOperationsAnalytics } from '../types/analytics.types';
import {
  CATEGORY_TONES,
  computeCropYieldBars,
  maxMetricValue,
  pickTone,
  QUALITY_TONES,
  toBarPercent,
} from '../utils/dashboardSelectors';
import { CropYieldBarList, DashboardCard, DonutChart, EmptyRows, MetricCard, ProgressBarRow } from './DashboardBlocks';

export interface HarvestSectionProps {
  data: HarvestOperationsAnalytics;
  filters: HarvestFilters;
  loading?: boolean;
  onChangeFilters: (next: HarvestFilters) => void;
  onResetFilters: () => void;
}

const HarvestFilterBar: React.FC<
  Pick<HarvestSectionProps, 'filters' | 'loading' | 'onChangeFilters' | 'onResetFilters'>
> = ({ filters, loading, onChangeFilters, onResetFilters }) => (
  <div className="dashboard-filter-bar" aria-label="Filtros dinámicos de cosechas">
    <div className="dashboard-filter-title">
      <Filter size={14} /> Filtros Dinámicos · Cosechas y Rendimiento {loading ? '(Actualizando...)' : ''}
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="harvest-start-date">Fecha inicio</label>
      <input
        id="harvest-start-date"
        type="date"
        value={filters.startDate}
        onChange={(e) => onChangeFilters({ ...filters, startDate: e.target.value })}
      />
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="harvest-end-date">Fecha fin</label>
      <input
        id="harvest-end-date"
        type="date"
        value={filters.endDate}
        onChange={(e) => onChangeFilters({ ...filters, endDate: e.target.value })}
      />
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="harvest-crop">Cultivo</label>
      <input
        id="harvest-crop"
        type="text"
        placeholder="Ej. Palta, Uva, Mandarina..."
        value={filters.crop}
        onChange={(e) => onChangeFilters({ ...filters, crop: e.target.value })}
      />
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="harvest-supervisor">Responsable</label>
      <input
        id="harvest-supervisor"
        type="text"
        placeholder="Ej. Hugo, Ana, Axel..."
        value={filters.supervisor}
        onChange={(e) => onChangeFilters({ ...filters, supervisor: e.target.value })}
      />
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="harvest-top">Top registros</label>
      <select
        id="harvest-top"
        value={filters.top}
        onChange={(e) => onChangeFilters({ ...filters, top: e.target.value })}
      >
        <option value="5">Top 5</option>
        <option value="10">Top 10</option>
        <option value="15">Top 15</option>
      </select>
    </div>

    <div className="dashboard-filter-actions">
      <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
        <RotateCcw size={14} /> Limpiar
      </button>
    </div>
  </div>
);

const HarvestMetrics: React.FC<{ data: HarvestOperationsAnalytics }> = ({ data }) => (
  <div className="metrics-grid">
    <MetricCard
      tone="sky"
      icon={<Scale size={24} />}
      title="Kilos Totales Cosechados"
      value={formatKilos(data.summary.totalKilos)}
      caption={`${data.summary.totalHarvests} partidas procesadas`}
    />
    <MetricCard
      tone="green"
      icon={<CheckCircle2 size={24} />}
      title="Cosecha Calidad Óptima"
      value={formatKilos(data.summary.optimalKilos)}
      caption="Apta para exportación directa"
      emphasizeValue
    />
    <MetricCard
      tone="red"
      icon={<AlertTriangle size={24} />}
      title="Kilos Merma / Descarte"
      value={formatKilos(data.summary.spoilageKilos)}
      caption={`Tasa de merma: ${formatPercent(data.summary.spoilageRatePercent, 1)}`}
      emphasizeValue
    />
    <MetricCard
      tone="emerald"
      icon={<TrendingUp size={24} />}
      title="Eficiencia de Cosecha"
      value={formatPercent(data.summary.harvestEfficiencyPercent, 1)}
      caption="Meta anual: > 90%"
      emphasizeValue
    />
  </div>
);

export const HarvestSection: React.FC<HarvestSectionProps> = ({
  data,
  filters,
  loading,
  onChangeFilters,
  onResetFilters,
}) => {
  const cropBars = computeCropYieldBars(data.byCrop);
  const maxMonthlyKilos = maxMetricValue(data.monthlySeries.map((row) => row.totalKilos));
  const maxSupervisorKilos = maxMetricValue(data.bySupervisor.map((row) => row.totalKilos));

  return (
    <>
      <HarvestFilterBar
        filters={filters}
        loading={loading}
        onChangeFilters={onChangeFilters}
        onResetFilters={onResetFilters}
      />
      <HarvestMetrics data={data} />

      <div className="dashboard-grid">
        <DashboardCard
          tone="emerald"
          icon={<CheckCircle2 size={18} />}
          title="Clasificación de Calidad y Destino Comercial"
          subtitle="Distribución circular de volumen cosechado (/cosechas/calidad)"
          badge={formatKilos(data.summary.totalKilos)}
        >
          <DonutChart
            slices={data.qualityBreakdown.map((item, index) => ({
              key: item.category,
              label: item.category,
              value: item.kilos,
              percent: item.percentage,
              formattedValue: formatKilos(item.kilos),
              tone: pickTone(QUALITY_TONES, index),
            }))}
            centerLabel="Eficiencia Neta"
            centerValue={formatPercent(data.summary.harvestEfficiencyPercent, 1)}
            centerSub={`${data.summary.totalHarvests} partidas`}
            emptyMessage="Sin cosechas clasificadas para los filtros aplicados."
          />
        </DashboardCard>

        <DashboardCard
          tone="sky"
          icon={<Scale size={18} />}
          title="Kilos Óptimos vs Merma por Especie Agrícola"
          subtitle="Comparativa en barras del rendimiento neto (/cosechas/por-cultivo)"
          badge={`${data.byCrop.length} cultivos`}
        >
          <CropYieldBarList bars={cropBars} emptyMessage="Sin cosechas registradas para los filtros aplicados." />
        </DashboardCard>
      </div>

      <div className="dashboard-grid">
        <DashboardCard
          tone="indigo"
          icon={<Calendar size={18} />}
          title="Evolución Mensual de Cosechas"
          subtitle="Producción total acumulada por mes (/cosechas/mensual)"
          badge={`${data.monthlySeries.length} periodos`}
        >
          <div className="bar-list">
            {data.monthlySeries.length > 0 ? (
              data.monthlySeries.map((row, index) => (
                <ProgressBarRow
                  key={row.period}
                  label={row.period}
                  meta={`${row.totalHarvests} partidas · merma ${formatPercent(row.spoilageRatePercent, 1)}`}
                  detail={formatKilos(row.optimalKilos)}
                  percent={toBarPercent(row.totalKilos, maxMonthlyKilos)}
                  tone={pickTone(CATEGORY_TONES, index)}
                />
              ))
            ) : (
              <EmptyRows message="Sin registros mensuales para los filtros aplicados." />
            )}
          </div>
        </DashboardCard>

        <DashboardCard
          tone="amber"
          icon={<Users size={18} />}
          title="Desempeño de Cosecha por Responsable"
          subtitle="Volumen y eficiencia liderada por supervisor (/cosechas/por-responsable)"
          badge={`${data.bySupervisor.length} responsables`}
        >
          <div className="bar-list">
            {data.bySupervisor.length > 0 ? (
              data.bySupervisor.map((row, index) => (
                <ProgressBarRow
                  key={row.supervisor}
                  label={row.supervisor}
                  meta={`${row.totalHarvests} cosechas · merma ${formatPercent(row.spoilageRatePercent, 1)}`}
                  detail={formatKilos(row.optimalKilos)}
                  percent={toBarPercent(row.totalKilos, maxSupervisorKilos)}
                  tone={pickTone(CATEGORY_TONES, index)}
                />
              ))
            ) : (
              <EmptyRows message="Sin responsables registrados para los filtros aplicados." />
            )}
          </div>
        </DashboardCard>
      </div>

      <DashboardCard
        tone="emerald"
        icon={<MapPin size={18} />}
        title="Rendimiento Productivo por Parcela (kg / ha)"
        subtitle="Cruce analítico SQL Server (cosechas) + MongoDB (parcelas) (/cosechas/rendimiento-parcela)"
        badge={`Top ${data.yieldByPlot.length} parcelas`}
      >
        {data.yieldByPlot.length > 0 ? (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Parcela</th>
                  <th>Tipo Suelo</th>
                  <th className="text-right">Área (ha)</th>
                  <th className="text-right">Kilos Óptimos</th>
                  <th className="text-right">Rendimiento</th>
                </tr>
              </thead>
              <tbody>
                {data.yieldByPlot.map((plot) => (
                  <tr key={plot.plotId}>
                    <td>
                      <span className="code-pill font-mono">{plot.plotId}</span>
                    </td>
                    <td>
                      <strong>{plot.plotName}</strong>
                    </td>
                    <td>
                      <span className="badge badge-info">{plot.soilType}</span>
                    </td>
                    <td className="text-right font-mono">{formatNumber(plot.areaHectares, 2)} ha</td>
                    <td className="text-right font-mono">{formatKilos(plot.optimalKilos)}</td>
                    <td className="text-right font-mono cell-strong">
                      <span className="text-tone tone-emerald">
                        {formatNumber(plot.yieldKgPerHa, 1)} kg/ha
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyRows message="Sin rendimientos por parcela para los filtros seleccionados." />
        )}
      </DashboardCard>
    </>
  );
};
