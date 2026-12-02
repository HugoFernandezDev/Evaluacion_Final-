import React from 'react';
import { Calendar, DollarSign, Filter, Layers, RotateCcw, TrendingUp, Users } from 'lucide-react';
import { formatCurrency, formatNumber } from '../../../shared/utils/formatters';
import type { WorkforceAnalytics, WorkforceFilters } from '../types/analytics.types';
import { CATEGORY_TONES, maxMetricValue, pickTone, toBarPercent } from '../utils/dashboardSelectors';
import { DashboardCard, DonutChart, EmptyRows, MetricCard, ProgressBarRow } from './DashboardBlocks';

export interface WorkforceSectionProps {
  data: WorkforceAnalytics;
  filters: WorkforceFilters;
  loading?: boolean;
  onChangeFilters: (next: WorkforceFilters) => void;
  onResetFilters: () => void;
}

const ROLE_OPTIONS = ['', 'ADMIN', 'SUPERVISOR', 'AGRONOMO', 'TECNICO', 'OPERARIO'];
const ACTIVITY_OPTIONS = ['', 'Riego', 'Fertilización', 'Fumigación', 'Poda', 'Siembra', 'Control de plagas'];

const WorkforceFilterBar: React.FC<
  Pick<WorkforceSectionProps, 'filters' | 'loading' | 'onChangeFilters' | 'onResetFilters'>
> = ({ filters, loading, onChangeFilters, onResetFilters }) => (
  <div className="dashboard-filter-bar" aria-label="Filtros dinámicos de mano de obra y nómina">
    <div className="dashboard-filter-title">
      <Filter size={14} /> Filtros Dinámicos · Mano de Obra, Nómina y Parcelas {loading ? '(Actualizando...)' : ''}
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="wf-start-date">Fecha inicio</label>
      <input
        id="wf-start-date"
        type="date"
        value={filters.startDate}
        onChange={(e) => onChangeFilters({ ...filters, startDate: e.target.value })}
      />
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="wf-end-date">Fecha fin</label>
      <input
        id="wf-end-date"
        type="date"
        value={filters.endDate}
        onChange={(e) => onChangeFilters({ ...filters, endDate: e.target.value })}
      />
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="wf-activity">Tipo de labor</label>
      <select
        id="wf-activity"
        value={filters.activityType}
        onChange={(e) => onChangeFilters({ ...filters, activityType: e.target.value })}
      >
        {ACTIVITY_OPTIONS.map((opt) => (
          <option key={opt || 'all'} value={opt}>
            {opt || 'Todas las labores'}
          </option>
        ))}
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="wf-role">Rol (Ranking)</label>
      <select
        id="wf-role"
        value={filters.role}
        onChange={(e) => onChangeFilters({ ...filters, role: e.target.value })}
      >
        {ROLE_OPTIONS.map((opt) => (
          <option key={opt || 'all'} value={opt}>
            {opt || 'Todos los roles'}
          </option>
        ))}
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="wf-status">Estado personal</label>
      <select
        id="wf-status"
        value={filters.activeStatus}
        onChange={(e) =>
          onChangeFilters({ ...filters, activeStatus: e.target.value as WorkforceFilters['activeStatus'] })
        }
      >
        <option value="">Activos (default)</option>
        <option value="true">Solo Activos</option>
        <option value="false">Solo Inactivos</option>
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="wf-groupby">Agrupar evolución</label>
      <select
        id="wf-groupby"
        value={filters.groupBy}
        onChange={(e) =>
          onChangeFilters({ ...filters, groupBy: e.target.value as WorkforceFilters['groupBy'] })
        }
      >
        <option value="mes">Por Mes</option>
        <option value="actividad">Por Actividad</option>
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="wf-plots-use">Parcelas por suelo</label>
      <select
        id="wf-plots-use"
        value={filters.plotsInUse}
        onChange={(e) =>
          onChangeFilters({ ...filters, plotsInUse: e.target.value as WorkforceFilters['plotsInUse'] })
        }
      >
        <option value="">Todas</option>
        <option value="true">Solo en uso</option>
        <option value="false">Solo libres</option>
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="wf-top">Top ranking</label>
      <select
        id="wf-top"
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

const WorkforceMetrics: React.FC<{ data: WorkforceAnalytics }> = ({ data }) => (
  <div className="metrics-grid">
    <MetricCard
      tone="indigo"
      icon={<Users size={24} />}
      title="Personal Activo en Campo"
      value={data.summary.activeUsers}
      caption={`De ${data.summary.totalUsers} colaboradores registrados`}
    />
    <MetricCard
      tone="sky"
      icon={<Layers size={24} />}
      title="Cuadrillas Asignadas"
      value={data.summary.totalAssignments}
      caption="Partes diarios ejecutados"
    />
    <MetricCard
      tone="emerald"
      icon={<DollarSign size={24} />}
      title="Costo Mano de Obra"
      value={formatCurrency(data.summary.totalLaborCost)}
      caption={`${formatNumber(data.summary.totalHoursWorked, 1)} horas efectivas`}
    />
    <MetricCard
      tone="amber"
      icon={<TrendingUp size={24} />}
      title="Tarifa Promedio Hora"
      value={formatCurrency(data.summary.averageHourlyRate)}
      caption="Promedio ponderado cuadrilla"
      emphasizeValue
    />
  </div>
);

const WorkerRankingCard: React.FC<{ data: WorkforceAnalytics }> = ({ data }) => (
  <DashboardCard
    tone="indigo"
    icon={<Users size={18} />}
    title="Ranking de Colaboradores con Mayor Participación y Jornales"
    subtitle="Ordenado por costo acumulado y asignaciones (/personal/ranking-trabajadores)"
    badge={`Top ${data.workerRanking.length}`}
  >
    {data.workerRanking.length > 0 ? (
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Código Usuario</th>
              <th>Colaborador</th>
              <th>Rol en Cuadrilla</th>
              <th className="text-right">Asignaciones</th>
              <th className="text-right">Costo Acumulado</th>
              <th className="text-center">Estado</th>
            </tr>
          </thead>
          <tbody>
            {data.workerRanking.map((worker) => (
              <tr key={worker.userId}>
                <td>
                  <span className="code-pill font-mono">{worker.userId}</span>
                </td>
                <td>
                  <strong>{worker.fullName}</strong>
                </td>
                <td>
                  <span className="badge badge-info">{worker.role}</span>
                </td>
                <td className="text-right font-mono">{worker.assignments} labores</td>
                <td className="text-right font-mono cell-strong">{formatCurrency(worker.accumulatedCost)}</td>
                <td className="text-center">
                  <span className="badge badge-success">Destacado</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <EmptyRows message="Sin asignaciones de personal para los filtros seleccionados." />
    )}
  </DashboardCard>
);

export const WorkforceSection: React.FC<WorkforceSectionProps> = ({
  data,
  filters,
  loading,
  onChangeFilters,
  onResetFilters,
}) => {
  const maxLaborCost = maxMetricValue(data.laborByActivity.map((labor) => labor.laborCost));
  const maxEvolutionCost = maxMetricValue(data.monthlyEvolution.map((item) => item.laborCost));
  const roleHeadcount = data.byRole.reduce((sum, entry) => sum + entry.count, 0);
  const totalHectares = data.plotsBySoil.reduce((sum, item) => sum + item.hectares, 0);

  return (
    <>
      <WorkforceFilterBar
        filters={filters}
        loading={loading}
        onChangeFilters={onChangeFilters}
        onResetFilters={onResetFilters}
      />
      <WorkforceMetrics data={data} />

      <div className="dashboard-grid">
        <DashboardCard
          tone="indigo"
          icon={<Users size={18} />}
          title="Estructura Organizacional por Rol Agrícola"
          subtitle="Distribución circular de colaboradores (/personal/por-rol)"
          badge={`${roleHeadcount} pers.`}
        >
          <DonutChart
            slices={data.byRole.map((roleEntry, index) => ({
              key: roleEntry.role,
              label: roleEntry.role,
              value: roleEntry.count,
              percent: roleEntry.percentage,
              formattedValue: `${roleEntry.count} pers.`,
              tone: pickTone(CATEGORY_TONES, index),
            }))}
            centerLabel={filters.activeStatus === 'false' ? 'Inactivos' : 'Personal Activo'}
            centerValue={`${roleHeadcount}`}
            centerSub={`de ${data.summary.totalUsers} registrados`}
            emptyMessage="Sin personal registrado para el filtro seleccionado."
          />
        </DashboardCard>

        <DashboardCard
          tone="emerald"
          icon={<DollarSign size={18} />}
          title="Costo de Mano de Obra por Tipo de Labor"
          subtitle="Gasto salarial y horas efectivas (/personal/mano-obra-por-actividad)"
          badge={formatCurrency(data.summary.totalLaborCost)}
        >
          <div className="bar-list">
            {data.laborByActivity.length > 0 ? (
              data.laborByActivity.map((labor, index) => (
                <ProgressBarRow
                  key={labor.activityType}
                  label={labor.activityType}
                  meta={`${formatNumber(labor.hoursWorked, 1)} hrs`}
                  detail={formatCurrency(labor.laborCost)}
                  percent={toBarPercent(labor.laborCost, maxLaborCost)}
                  tone={pickTone(CATEGORY_TONES, index)}
                />
              ))
            ) : (
              <EmptyRows message="Sin costos de mano de obra para los filtros aplicados." />
            )}
          </div>
        </DashboardCard>
      </div>

      <div className="dashboard-grid">
        <DashboardCard
          tone="sky"
          icon={<Calendar size={18} />}
          title={`Evolución de Mano de Obra (${filters.groupBy === 'actividad' ? 'Por Actividad' : 'Mensual'})`}
          subtitle="Horas trabajadas, asignaciones y costo (/personal/mensual)"
          badge={`${data.monthlyEvolution.length} grupos`}
        >
          <div className="bar-list">
            {data.monthlyEvolution.length > 0 ? (
              data.monthlyEvolution.map((item, index) => (
                <ProgressBarRow
                  key={item.label}
                  label={item.label}
                  meta={`${formatNumber(item.hoursWorked, 1)} hrs · ${item.assignments} asig.`}
                  detail={formatCurrency(item.laborCost)}
                  percent={toBarPercent(item.laborCost, maxEvolutionCost)}
                  tone={pickTone(CATEGORY_TONES, index)}
                />
              ))
            ) : (
              <EmptyRows message="Sin datos de evolución para los filtros seleccionados." />
            )}
          </div>
        </DashboardCard>

        <DashboardCard
          tone="amber"
          icon={<Layers size={18} />}
          title="Distribución de Parcelas por Tipo de Suelo"
          subtitle="Superficie y uso operativo (/personal/parcelas-por-suelo)"
          badge={`${formatNumber(totalHectares, 1)} ha`}
        >
          <DonutChart
            slices={data.plotsBySoil.map((soil, index) => ({
              key: soil.soilType,
              label: soil.soilType,
              value: soil.hectares,
              percent: soil.hectaresPercentage,
              formattedValue: `${formatNumber(soil.hectares, 1)} ha`,
              hint: `${soil.inUsePlots}/${soil.totalPlots} en uso`,
              tone: pickTone(CATEGORY_TONES, index),
            }))}
            centerLabel="Superficie"
            centerValue={`${formatNumber(totalHectares, 0)} ha`}
            centerSub={`${data.plotsBySoil.length} suelos`}
            emptyMessage="Sin parcelas para el filtro seleccionado."
          />
        </DashboardCard>
      </div>

      <WorkerRankingCard data={data} />
    </>
  );
};
