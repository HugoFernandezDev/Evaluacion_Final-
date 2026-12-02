import React from 'react';
import { Activity, Calendar, DollarSign, Layers, Package, Scale, Sparkles, TrendingUp, Users } from 'lucide-react';
import { formatCurrency, formatKilos, formatNumber, formatPercent } from '../../../shared/utils/formatters';
import type { HarvestMonthlyPoint, PlotBySoilPoint } from '../types/analytics.types';
import type { GeneralDashboardView } from '../utils/dashboardSelectors';
import {
  CATEGORY_TONES,
  formatCompactCurrency,
  LOW_STOCK_ALERT_UNITS,
  maxMetricValue,
  pickTone,
  toBarPercent,
  toTons,
} from '../utils/dashboardSelectors';
import { CropYieldBarList, DashboardCard, DonutChart, EmptyRows, MetricCard, ProgressBarRow } from './DashboardBlocks';

export interface GeneralSectionProps {
  view: GeneralDashboardView;
  monthlyHarvests?: HarvestMonthlyPoint[];
  plotsBySoil?: PlotBySoilPoint[];
}

const GeneralMetrics: React.FC<{ view: GeneralDashboardView }> = ({ view }) => (
  <div className="metrics-grid">
    <MetricCard
      tone="emerald"
      icon={<Scale size={24} />}
      title="Producción Cosechada"
      value={`${formatNumber(toTons(view.cards.harvestedKilos), 1)} tn`}
      caption={
        <span className="metric-caption-trend">
          <TrendingUp size={13} /> {formatPercent(view.cards.harvestEfficiencyPercent, 1)} eficiencia neta
        </span>
      }
    />
    <MetricCard
      tone="sky"
      icon={<Package size={24} />}
      title="Valor Inventario Insumos"
      value={formatCurrency(view.cards.inventoryValue)}
      caption={`${view.cards.criticalStockSupplies} insumos en stock crítico`}
    />
    <MetricCard
      tone="indigo"
      icon={<Users size={24} />}
      title="Gasto en Mano de Obra"
      value={formatCurrency(view.cards.totalLaborCost)}
      caption={`${view.cards.activeUsers} trabajadores en nómina`}
    />
    <MetricCard
      tone="amber"
      icon={<Activity size={24} />}
      title="Cumplimiento de Labores"
      value={formatPercent(view.cards.activityCompletionRatePercent, 1)}
      caption="Mantenimiento y fertirriego"
      emphasizeValue
    />
  </div>
);

const CostStructureCard: React.FC<{ view: GeneralDashboardView }> = ({ view }) => (
  <DashboardCard
    tone="emerald"
    icon={<DollarSign size={18} />}
    title="Estructura de Costos Operativos Acumulados"
    subtitle="Distribución porcentual del capital y gasto operativo"
    badge={formatCurrency(view.totalOperatingCost)}
  >
    <DonutChart
      slices={view.costShares.map((share) => ({
        key: share.category,
        label: share.category,
        value: share.amount,
        percent: share.percent,
        formattedValue: formatCurrency(share.amount),
        compactValue: formatCompactCurrency(share.amount),
        tone: share.tone,
      }))}
      centerLabel="Total Acumulado"
      centerValue={formatCompactCurrency(view.totalOperatingCost)}
      centerSub={`${view.costShares.length} rubros`}
      emptyMessage="Sin movimientos de costos registrados."
    />
    <div className="dashboard-insight">
      <Sparkles size={16} className="tone-icon tone-amber" />
      <span>
        <strong>Optimización Analítica:</strong> Los insumos representan el mayor activo inmovilizado. Se
        recomienda rotar los lotes de fertilizantes para evitar degradación.
      </span>
    </div>
  </DashboardCard>
);

const CropYieldCard: React.FC<{ view: GeneralDashboardView }> = ({ view }) => (
  <DashboardCard
    tone="sky"
    icon={<Scale size={18} />}
    title="Cosecha Neta vs Merma por Cultivo (kg)"
    subtitle="Comparativa en barras de kilos óptimos cosechados frente al descarte en campo"
    badge={`${view.cropYieldBars.length} cultivos`}
  >
    <CropYieldBarList bars={view.cropYieldBars} emptyMessage="Sin cosechas registradas." />
  </DashboardCard>
);

const MonthlyHarvestHighlightCard: React.FC<{ monthlyHarvests: HarvestMonthlyPoint[] }> = ({ monthlyHarvests }) => {
  const maxTotal = maxMetricValue(monthlyHarvests.map((row) => row.totalKilos));
  return (
    <DashboardCard
      tone="indigo"
      icon={<Calendar size={18} />}
      title="Evolución Mensual de Cosechas"
      subtitle="Tendencia consolidada por periodo (/cosechas/mensual)"
      badge={`${monthlyHarvests.length} meses`}
    >
      <div className="bar-list">
        {monthlyHarvests.length > 0 ? (
          monthlyHarvests.map((row, index) => (
            <ProgressBarRow
              key={row.period}
              label={row.period}
              meta={`${row.totalHarvests} partidas · merma ${formatPercent(row.spoilageRatePercent, 1)}`}
              detail={formatKilos(row.optimalKilos)}
              percent={toBarPercent(row.totalKilos, maxTotal)}
              tone={pickTone(CATEGORY_TONES, index)}
            />
          ))
        ) : (
          <EmptyRows message="Sin serie mensual de cosechas disponible." />
        )}
      </div>
    </DashboardCard>
  );
};

const SoilOverviewCard: React.FC<{ plotsBySoil: PlotBySoilPoint[] }> = ({ plotsBySoil }) => {
  const totalHectares = plotsBySoil.reduce((sum, item) => sum + item.hectares, 0);
  return (
    <DashboardCard
      tone="amber"
      icon={<Layers size={18} />}
      title="Distribución de Terrenos por Tipo de Suelo"
      subtitle="Hectáreas productivas consolidadas (/personal/parcelas-por-suelo)"
      badge={`${formatNumber(totalHectares, 1)} ha`}
    >
      <DonutChart
        slices={plotsBySoil.map((soil, index) => ({
          key: soil.soilType,
          label: soil.soilType,
          value: soil.hectares,
          percent: soil.hectaresPercentage,
          formattedValue: `${formatNumber(soil.hectares, 1)} ha`,
          hint: `${soil.inUsePlots}/${soil.totalPlots} parcelas en uso`,
          tone: pickTone(CATEGORY_TONES, index),
        }))}
        centerLabel="Superficie Total"
        centerValue={`${formatNumber(totalHectares, 0)} ha`}
        centerSub={`${plotsBySoil.length} tipos suelo`}
        emptyMessage="Sin datos de parcelas por suelo."
      />
    </DashboardCard>
  );
};

const TopSuppliesCard: React.FC<{ view: GeneralDashboardView }> = ({ view }) => (
  <DashboardCard
    tone="emerald"
    icon={<Package size={18} />}
    title="Insumos de Mayor Consumo y Gasto en Campo"
    subtitle="Cruce relacional de actividades y catálogo de insumos generado por Backend Analítico"
    badge={`Top ${view.topConsumedSupplies.length}`}
  >
    {view.topConsumedSupplies.length > 0 ? (
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Código Insumo</th>
              <th>Descripción de Insumo</th>
              <th className="text-right">Cantidad Aplicada</th>
              <th className="text-right">Gasto Acumulado</th>
              <th className="text-right">Stock Remanente</th>
              <th className="text-center">Estado Stock</th>
            </tr>
          </thead>
          <tbody>
            {view.topConsumedSupplies.map((row) => (
              <tr key={row.supplyId}>
                <td>
                  <span className="code-pill font-mono">{row.supplyId}</span>
                </td>
                <td>
                  <strong>{row.name}</strong>
                </td>
                <td className="text-right font-mono">{formatNumber(row.consumedQuantity, 0)} unid.</td>
                <td className="text-right font-mono cell-strong">{formatCurrency(row.totalSpent)}</td>
                <td className="text-right font-mono">{formatNumber(row.currentStock, 0)}</td>
                <td className="text-center">
                  {row.currentStock < LOW_STOCK_ALERT_UNITS ? (
                    <span className="badge badge-danger">Alerta Crítica</span>
                  ) : (
                    <span className="badge badge-success">Abastecido</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <EmptyRows message="Sin registros de consumo de insumos." />
    )}
  </DashboardCard>
);

export const GeneralSection: React.FC<GeneralSectionProps> = ({
  view,
  monthlyHarvests = [],
  plotsBySoil = [],
}) => (
  <>
    <GeneralMetrics view={view} />
    <div className="dashboard-grid">
      <CostStructureCard view={view} />
      <CropYieldCard view={view} />
    </div>
    {(monthlyHarvests.length > 0 || plotsBySoil.length > 0) && (
      <div className="dashboard-grid">
        <MonthlyHarvestHighlightCard monthlyHarvests={monthlyHarvests} />
        <SoilOverviewCard plotsBySoil={plotsBySoil} />
      </div>
    )}
    <TopSuppliesCard view={view} />
  </>
);
