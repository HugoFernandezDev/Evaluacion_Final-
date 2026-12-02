import React, { useState } from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import { formatKilos, formatPercent } from '../../../shared/utils/formatters';
import type { ChartTone, CropYieldBar } from '../utils/dashboardSelectors';

export interface MetricCardProps {
  icon: React.ReactNode;
  title: string;
  value: React.ReactNode;
  caption: React.ReactNode;
  tone: ChartTone;
  emphasizeValue?: boolean;
}

export const MetricCard: React.FC<MetricCardProps> = ({ icon, title, value, caption, tone, emphasizeValue }) => (
  <div className={`metric-card tone-${tone}`}>
    <div className="metric-icon-wrap metric-icon-wrap--toned">{icon}</div>
    <div className="metric-info">
      <h4>{title}</h4>
      <div className={`metric-value font-mono${emphasizeValue ? ' metric-value--toned' : ''}`}>{value}</div>
      <div className="metric-caption">{caption}</div>
    </div>
  </div>
);

export interface DashboardCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  tone?: ChartTone;
  children: React.ReactNode;
}

export const DashboardCard: React.FC<DashboardCardProps> = ({ title, subtitle, icon, badge, tone = 'emerald', children }) => (
  <div className="card dashboard-panel">
    <div className="dashboard-card-header">
      <div className="dashboard-card-heading">
        {icon && <span className={`dashboard-card-icon tone-${tone}`}>{icon}</span>}
        <div className="dashboard-card-titles">
          <h3 className="dashboard-card-title">{title}</h3>
          {subtitle && <p className="dashboard-card-subtitle">{subtitle}</p>}
        </div>
      </div>
      {badge && <div className="dashboard-card-badge font-mono">{badge}</div>}
    </div>
    <div className="dashboard-card-body">{children}</div>
  </div>
);

export interface ProgressBarRowProps {
  label: React.ReactNode;
  detail: React.ReactNode;
  meta?: React.ReactNode;
  percent: number;
  tone: ChartTone;
}

export const ProgressBarRow: React.FC<ProgressBarRowProps> = ({ label, detail, meta, percent, tone }) => (
  <div className="bar-row-card">
    <div className="bar-label-row">
      <div className="bar-label-main">
        <span className={`bar-label-dot tone-${tone}`} />
        <span className="bar-label">{label}</span>
        {meta && <span className="bar-meta-pill">{meta}</span>}
      </div>
      <span className="bar-detail-value font-mono">{detail}</span>
    </div>
    <div className="progress-track">
      <div className={`progress-fill tone-${tone}`} style={{ width: `${Math.max(percent, 3)}%` }} />
    </div>
  </div>
);

export interface StatRowProps {
  label: React.ReactNode;
  value: React.ReactNode;
}

export const StatRow: React.FC<StatRowProps> = ({ label, value }) => (
  <div className="stat-row">
    <div>{label}</div>
    <div className="stat-row-value">{value}</div>
  </div>
);

export const EmptyRows: React.FC<{ message: string }> = ({ message }) => (
  <p className="dashboard-empty-rows">{message}</p>
);

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  percent: number;
  formattedValue: string;
  compactValue?: string;
  hint?: string;
  tone: ChartTone;
}

export interface DonutChartProps {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  centerSub?: string;
  emptyMessage: string;
}

const DONUT_RADIUS = 80;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const MIN_VISIBLE_ARC = 6;

export const DonutChart: React.FC<DonutChartProps> = ({
  slices,
  centerLabel,
  centerValue,
  centerSub,
  emptyMessage,
}) => {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const positiveSlices = slices.filter((slice) => slice.value > 0);
  const totalValue = positiveSlices.reduce((sum, slice) => sum + slice.value, 0);

  if (positiveSlices.length === 0 || totalValue <= 0) {
    return <EmptyRows message={emptyMessage} />;
  }

  const segmentGap = positiveSlices.length > 1 ? 2.2 : 0;
  const rawArcs = positiveSlices.map((slice) => Math.max((slice.value / totalValue) * DONUT_CIRCUMFERENCE, MIN_VISIBLE_ARC));
  const rawArcSum = rawArcs.reduce((sum, arc) => sum + arc, 0);
  const scaleFactor = rawArcSum > 0 ? DONUT_CIRCUMFERENCE / rawArcSum : 1;

  const segments = positiveSlices.reduce<Array<DonutSlice & { visibleArc: number; dashOffset: number; nextOffset: number }>>(
    (acc, slice, index) => {
      const normalizedArc = rawArcs[index] * scaleFactor;
      const visibleArc = Math.max(2, normalizedArc - segmentGap);
      const startArc = acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
      acc.push({
        ...slice,
        visibleArc,
        dashOffset: -startArc,
        nextOffset: startArc + normalizedArc,
      });
      return acc;
    },
    [],
  );

  const activeSlice = segments.find((segment) => segment.key === activeKey) ?? null;

  return (
    <div className="donut-chart-layout">
      <div className="donut-svg-wrap" onMouseLeave={() => setActiveKey(null)}>
        <svg className="donut-svg" viewBox="0 0 210 210" role="img" aria-label={centerLabel}>
          <circle className="donut-track" cx="105" cy="105" r={DONUT_RADIUS} />
          <g transform="rotate(-90 105 105)">
            {segments.map((segment) => {
              const isHighlighted = activeKey === segment.key;
              const isDimmed = activeKey !== null && !isHighlighted;
              return (
                <circle
                  key={segment.key}
                  cx="105"
                  cy="105"
                  r={DONUT_RADIUS}
                  className={`donut-slice tone-${segment.tone}${isHighlighted ? ' donut-slice--active' : ''}${isDimmed ? ' donut-slice--dimmed' : ''}`}
                  strokeDasharray={`${segment.visibleArc} ${DONUT_CIRCUMFERENCE - segment.visibleArc}`}
                  strokeDashoffset={segment.dashOffset}
                  onMouseEnter={() => setActiveKey(segment.key)}
                >
                  <title>{`${segment.label}: ${segment.formattedValue} (${formatPercent(segment.percent, 1)})`}</title>
                </circle>
              );
            })}
          </g>
        </svg>
        <div className="donut-center">
          <span className="donut-center-label">{activeSlice ? activeSlice.label : centerLabel}</span>
          <strong className={`donut-center-value font-mono${activeSlice ? ` text-tone tone-${activeSlice.tone}` : ''}`}>
            {activeSlice ? formatPercent(activeSlice.percent, 1) : centerValue}
          </strong>
          {activeSlice ? (
            <span className="donut-center-sub font-mono">{activeSlice.compactValue ?? activeSlice.formattedValue}</span>
          ) : (
            centerSub && <span className="donut-center-sub">{centerSub}</span>
          )}
        </div>
      </div>

      <div className="donut-legend">
        {slices.map((slice) => {
          const isActive = activeKey === slice.key;
          return (
            <div
              key={slice.key}
              className={`donut-legend-row${isActive ? ' donut-legend-row--active' : ''}`}
              onMouseEnter={() => setActiveKey(slice.key)}
              onMouseLeave={() => setActiveKey(null)}
            >
              <div className="donut-legend-main">
                <span className={`donut-legend-dot tone-${slice.tone}`} />
                <div className="donut-legend-text">
                  <div className="donut-legend-label">{slice.label}</div>
                  {slice.hint && <div className="stat-row-hint">{slice.hint}</div>}
                </div>
              </div>
              <div className="donut-legend-metrics font-mono">
                <span className="donut-legend-val">{slice.formattedValue}</span>
                <span className={`donut-legend-pct tone-${slice.tone}`}>{formatPercent(slice.percent, 1)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface CropYieldBarListProps {
  bars: CropYieldBar[];
  emptyMessage: string;
}

export const CropYieldBarList: React.FC<CropYieldBarListProps> = ({ bars, emptyMessage }) => (
  <>
    <div className="bar-list">
      {bars.length > 0 ? (
        bars.map((bar) => (
          <div key={bar.crop} className="bar-row-card">
            <div className="bar-label-row">
              <div className="bar-label-main">
                <span className="bar-label-dot tone-emerald" />
                <strong className="bar-label">{bar.crop}</strong>
                <span className="bar-meta-pill font-mono">{formatPercent(bar.optimalPercent, 1)} óptimo</span>
              </div>
              <span className="bar-detail-value font-mono">
                <span className="text-tone tone-emerald">{formatKilos(bar.optimalKilos)}</span>
                <span className="bar-detail-sep">/</span>
                <span className="text-tone tone-rose">{formatKilos(bar.spoilageKilos)} merma</span>
              </span>
            </div>
            <div className="progress-track">
              <div className="split-bar" style={{ width: `${Math.max(bar.relativeWidthPercent, 4)}%` }}>
                <div className="split-bar-part tone-emerald" style={{ width: `${bar.optimalPercent}%` }} />
                <div className="split-bar-part tone-rose" style={{ width: `${100 - bar.optimalPercent}%` }} />
              </div>
            </div>
          </div>
        ))
      ) : (
        <EmptyRows message={emptyMessage} />
      )}
    </div>
    <div className="chart-legend">
      <span className="chart-legend-item">
        <span className="chart-legend-swatch tone-emerald" /> Kilos Óptimos (Exportación)
      </span>
      <span className="chart-legend-item">
        <span className="chart-legend-swatch tone-rose" /> Merma / Descarte Técnico
      </span>
    </div>
  </>
);

export interface SectionStateProps {
  loading: boolean;
  error?: string;
  hasData: boolean;
  sectionLabel: string;
  onRetry: () => void;
  children: React.ReactNode;
}

/** Shows loading, error or empty inside a dashboard section; the content only renders with data. */
export const SectionState: React.FC<SectionStateProps> = ({ loading, error, hasData, sectionLabel, onRetry, children }) => {
  if (loading && !hasData) {
    return (
      <div className="dashboard-section-state" role="status">
        <RefreshCw className="animate-spin" size={22} aria-hidden="true" />
        <p>Cargando {sectionLabel.toLowerCase()}...</p>
      </div>
    );
  }
  if (error && !hasData) {
    return (
      <div className="dashboard-section-state dashboard-section-state--error" role="alert">
        <AlertTriangle size={26} aria-hidden="true" />
        <p>
          No se pudo cargar {sectionLabel.toLowerCase()}: {error}
        </p>
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Reintentar
        </button>
      </div>
    );
  }
  if (!hasData) {
    return (
      <div className="dashboard-section-state" role="status">
        <Inbox size={26} aria-hidden="true" />
        <p>El servicio analítico no devolvió datos para {sectionLabel.toLowerCase()}.</p>
      </div>
    );
  }
  return <>{children}</>;
};
