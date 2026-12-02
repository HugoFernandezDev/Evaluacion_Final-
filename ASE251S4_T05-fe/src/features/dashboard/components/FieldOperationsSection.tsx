import React from 'react';
import { Activity, AlertTriangle, DollarSign, Filter, Package, RotateCcw, TrendingUp } from 'lucide-react';
import { formatCurrency, formatNumber, formatPercent } from '../../../shared/utils/formatters';
import type { FieldOperationsAnalytics, FieldOperationsFilters } from '../types/analytics.types';
import {
  CATEGORY_TONES,
  formatCompactCurrency,
  maxMetricValue,
  pickTone,
  toBarPercent,
} from '../utils/dashboardSelectors';
import { DashboardCard, DonutChart, EmptyRows, MetricCard, ProgressBarRow } from './DashboardBlocks';

export interface FieldOperationsSectionProps {
  data: FieldOperationsAnalytics;
  filters: FieldOperationsFilters;
  loading?: boolean;
  onChangeFilters: (next: FieldOperationsFilters) => void;
  onResetFilters: () => void;
}

const SUPPLY_TYPE_OPTIONS = ['', 'FERTILIZANTE', 'FUNGICIDA', 'PESTICIDA', 'HERBICIDA', 'SEMILLA', 'OTRO'];
const ACTIVITY_TYPE_OPTIONS = ['', 'Riego', 'Fertilización', 'Fumigación', 'Poda', 'Siembra', 'Control de plagas'];

const FieldOperationsFilterBar: React.FC<
  Pick<FieldOperationsSectionProps, 'filters' | 'loading' | 'onChangeFilters' | 'onResetFilters'>
> = ({ filters, loading, onChangeFilters, onResetFilters }) => (
  <div className="dashboard-filter-bar" aria-label="Filtros dinámicos de operaciones de campo">
    <div className="dashboard-filter-title">
      <Filter size={14} /> Filtros Dinámicos · Operaciones de Campo e Insumos {loading ? '(Actualizando...)' : ''}
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="field-start-date">Fecha inicio</label>
      <input
        id="field-start-date"
        type="date"
        value={filters.startDate}
        onChange={(e) => onChangeFilters({ ...filters, startDate: e.target.value })}
      />
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="field-end-date">Fecha fin</label>
      <input
        id="field-end-date"
        type="date"
        value={filters.endDate}
        onChange={(e) => onChangeFilters({ ...filters, endDate: e.target.value })}
      />
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="field-activity-type">Tipo de labor</label>
      <select
        id="field-activity-type"
        value={filters.activityType}
        onChange={(e) => onChangeFilters({ ...filters, activityType: e.target.value })}
      >
        {ACTIVITY_TYPE_OPTIONS.map((opt) => (
          <option key={opt || 'all'} value={opt}>
            {opt || 'Todas las labores'}
          </option>
        ))}
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="field-completed">Estado labor</label>
      <select
        id="field-completed"
        value={filters.completed}
        onChange={(e) =>
          onChangeFilters({ ...filters, completed: e.target.value as FieldOperationsFilters['completed'] })
        }
      >
        <option value="">Todas</option>
        <option value="true">Completadas</option>
        <option value="false">Pendientes</option>
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="field-supply-type">Categoría insumo</label>
      <select
        id="field-supply-type"
        value={filters.supplyType}
        onChange={(e) => onChangeFilters({ ...filters, supplyType: e.target.value })}
      >
        {SUPPLY_TYPE_OPTIONS.map((opt) => (
          <option key={opt || 'all'} value={opt}>
            {opt || 'Todas las categorías'}
          </option>
        ))}
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="field-stock-limit">Umbral stock crítico</label>
      <select
        id="field-stock-limit"
        value={filters.stockLimit}
        onChange={(e) => onChangeFilters({ ...filters, stockLimit: e.target.value })}
      >
        <option value="10">≤ 10 unid.</option>
        <option value="20">≤ 20 unid.</option>
        <option value="50">≤ 50 unid.</option>
        <option value="100">≤ 100 unid.</option>
      </select>
    </div>

    <div className="dashboard-filter-field">
      <label htmlFor="field-top">Top registros</label>
      <select
        id="field-top"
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

const FieldOperationsMetrics: React.FC<{ data: FieldOperationsAnalytics }> = ({ data }) => (
  <div className="metrics-grid">
    <MetricCard
      tone="emerald"
      icon={<Activity size={24} />}
      title="Total Labores de Campo"
      value={data.activities.totalActivities}
      caption={`${data.activities.completed} completadas (${formatPercent(data.activities.completionRatePercent, 1)})`}
    />
    <MetricCard
      tone="sky"
      icon={<DollarSign size={24} />}
      title="Costo Labores Acumulado"
      value={formatCurrency(data.activities.accumulatedTotalCost)}
      caption="Insumos aplicados en campo"
    />
    <MetricCard
      tone="green"
      icon={<Package size={24} />}
      title="Valor Total Inventario"
      value={formatCurrency(data.supplies.totalInventoryValue)}
      caption={`${data.supplies.totalSupplies} referencias activas`}
    />
    <MetricCard
      tone="red"
      icon={<AlertTriangle size={24} />}
      title="Insumos Stock Crítico"
      value={data.supplies.criticalStockSupplies}
      caption="Requieren orden de compra"
      emphasizeValue
    />
  </div>
);

const ActivityCostCard: React.FC<{ data: FieldOperationsAnalytics }> = ({ data }) => {
  const maxCost = maxMetricValue(data.activitiesByType.map((entry) => entry.totalCost));
  return (
    <DashboardCard
      tone="emerald"
      icon={<Activity size={18} />}
      title="Costo e Intensidad por Tipo de Labor Agrícola"
      subtitle="Distribución en barras de inversión agronómica (/campo/actividades/por-tipo)"
      badge={formatCurrency(data.activities.accumulatedTotalCost)}
    >
      <div className="bar-list">
        {data.activitiesByType.length > 0 ? (
          data.activitiesByType.map((entry, index) => (
            <ProgressBarRow
              key={entry.activityType}
              label={entry.activityType}
              meta={`${entry.count} ejecuciones`}
              detail={formatCurrency(entry.totalCost)}
              percent={toBarPercent(entry.totalCost, maxCost)}
              tone={pickTone(CATEGORY_TONES, index)}
            />
          ))
        ) : (
          <EmptyRows message="Sin labores de campo para los filtros aplicados." />
        )}
      </div>
    </DashboardCard>
  );
};

const SupplyValueCard: React.FC<{ data: FieldOperationsAnalytics }> = ({ data }) => (
  <DashboardCard
    tone="sky"
    icon={<Package size={18} />}
    title="Distribución de Valor por Categoría de Insumo"
    subtitle="Capital inmovilizado en bodega (/campo/insumos/por-tipo)"
    badge={formatCurrency(data.supplies.totalInventoryValue)}
  >
    <DonutChart
      slices={data.suppliesByType.map((category, index) => ({
        key: category.supplyType,
        label: category.supplyType,
        value: category.value,
        percent: category.valuePercentage,
        formattedValue: formatCurrency(category.value),
        compactValue: formatCompactCurrency(category.value),
        hint: `${category.items} variedades • ${formatNumber(category.stock, 0)} unid.`,
        tone: pickTone(CATEGORY_TONES, index),
      }))}
      centerLabel="Valor Inventario"
      centerValue={formatCompactCurrency(data.supplies.totalInventoryValue)}
      centerSub={`${data.supplies.totalSupplies} insumos`}
      emptyMessage="Sin insumos activos para los filtros aplicados."
    />
  </DashboardCard>
);

const TopConsumptionCard: React.FC<{ data: FieldOperationsAnalytics }> = ({ data }) => {
  const maxSpent = maxMetricValue(data.topConsumption.map((row) => row.totalSpent));
  return (
    <DashboardCard
      tone="indigo"
      icon={<TrendingUp size={18} />}
      title="Ranking de Consumo de Insumos en Campo"
      subtitle="Mayor gasto aplicado por actividad (/campo/insumos/consumo)"
      badge={`Top ${data.topConsumption.length}`}
    >
      <div className="bar-list">
        {data.topConsumption.length > 0 ? (
          data.topConsumption.map((row, index) => (
            <ProgressBarRow
              key={row.supplyId}
              label={row.name}
              meta={`${formatNumber(row.consumedQuantity, 0)} unid. · stock ${formatNumber(row.currentStock, 0)}`}
              detail={formatCurrency(row.totalSpent)}
              percent={toBarPercent(row.totalSpent, maxSpent)}
              tone={pickTone(CATEGORY_TONES, index)}
            />
          ))
        ) : (
          <EmptyRows message="Sin registros de consumo para el filtro seleccionado." />
        )}
      </div>
    </DashboardCard>
  );
};

const CriticalStockCard: React.FC<{ data: FieldOperationsAnalytics; stockLimit: string }> = ({
  data,
  stockLimit,
}) => (
  <DashboardCard
    tone="rose"
    icon={<AlertTriangle size={18} />}
    title={`Insumos en Alerta de Stock Crítico (≤ ${stockLimit || '20'} unidades)`}
    subtitle="Control preventivo de reposición (/campo/insumos/stock-critico)"
    badge={`${data.criticalStock.length} alertas`}
  >
    {data.criticalStock.length > 0 ? (
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre Insumo</th>
              <th>Categoría</th>
              <th>Stock Actual</th>
              <th>Proveedor Homologado</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {data.criticalStock.map((item) => (
              <tr key={item.supplyId}>
                <td>
                  <span className="code-pill font-mono">{item.supplyId}</span>
                </td>
                <td>
                  <strong>{item.name}</strong>
                </td>
                <td>
                  <span className="badge badge-info">{item.supplyType}</span>
                </td>
                <td>
                  <span className="font-mono cell-strong text-tone tone-red">
                    {item.stock} {item.unitOfMeasure}
                  </span>
                </td>
                <td>{item.supplier}</td>
                <td>
                  <span className="badge badge-danger">Reabastecer</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <EmptyRows message="Ningún insumo está por debajo del stock crítico seleccionado." />
    )}
  </DashboardCard>
);

export const FieldOperationsSection: React.FC<FieldOperationsSectionProps> = ({
  data,
  filters,
  loading,
  onChangeFilters,
  onResetFilters,
}) => (
  <>
    <FieldOperationsFilterBar
      filters={filters}
      loading={loading}
      onChangeFilters={onChangeFilters}
      onResetFilters={onResetFilters}
    />
    <FieldOperationsMetrics data={data} />
    <div className="dashboard-grid">
      <ActivityCostCard data={data} />
      <SupplyValueCard data={data} />
    </div>
    <TopConsumptionCard data={data} />
    <CriticalStockCard data={data} stockLimit={filters.stockLimit} />
  </>
);
