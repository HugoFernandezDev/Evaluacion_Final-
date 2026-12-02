import type {
  CostCategoryPoint,
  CropYieldPoint,
  GeneralAnalyticsCards,
  GeneralDashboardAnalytics,
} from '../types/analytics.types';

export type ChartTone = 'emerald' | 'sky' | 'green' | 'red' | 'indigo' | 'amber' | 'violet' | 'rose';

const FULL_BAR_PERCENT = 100;
const KILOS_PER_TON = 1000;
/** Reference spend that fills a whole bar, so small costs stay visible next to large ones. */
export const ACTIVITY_COST_BAR_SCALE = 30000;
export const LABOR_COST_BAR_SCALE = 35000;
/** Remaining stock under this many units is flagged in the top consumed supplies table. */
export const LOW_STOCK_ALERT_UNITS = 50;

const COST_SHARE_TONES: readonly ChartTone[] = ['emerald', 'indigo', 'sky', 'amber', 'violet', 'rose'];
export const QUALITY_TONES: readonly ChartTone[] = ['emerald', 'sky', 'rose', 'amber', 'indigo'];
export const CATEGORY_TONES: readonly ChartTone[] = ['emerald', 'sky', 'indigo', 'amber', 'violet', 'rose'];

export const EMPTY_GENERAL_CARDS: GeneralAnalyticsCards = {
  harvestedKilos: 0,
  harvestEfficiencyPercent: 0,
  inventoryValue: 0,
  criticalStockSupplies: 0,
  totalLaborCost: 0,
  activeUsers: 0,
  activityCompletionRatePercent: 0,
};

export interface CostShare extends CostCategoryPoint {
  percent: number;
  tone: ChartTone;
}

export interface CropYieldBar extends CropYieldPoint {
  optimalPercent: number;
  relativeWidthPercent: number;
}

export interface GeneralDashboardView {
  cards: GeneralAnalyticsCards;
  totalOperatingCost: number;
  costShares: CostShare[];
  cropYieldBars: CropYieldBar[];
  topConsumedSupplies: GeneralDashboardAnalytics['topConsumedSupplies'];
}

/** Bar length as a percentage of a reference value, capped at a full bar. */
export function toBarPercent(value: number, referenceValue: number): number {
  if (referenceValue <= 0) return 0;
  return Math.min((value / referenceValue) * FULL_BAR_PERCENT, FULL_BAR_PERCENT);
}

/** Largest positive metric in a series, with a safe floor so bar ratios stay valid. */
export function maxMetricValue(values: number[], fallback = 1): number {
  const peak = values.reduce((highest, current) => (current > highest ? current : highest), 0);
  return peak > 0 ? peak : fallback;
}

/** Compact currency readout for tight visualization centers like donut rings. */
export function formatCompactCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}S/ ${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 10_000) {
    return `${sign}S/ ${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}S/ ${abs.toLocaleString('es-PE', { maximumFractionDigits: 0 })}`;
}

export function toTons(kilos: number): number {
  return kilos / KILOS_PER_TON;
}

export function pickTone(tones: readonly ChartTone[], index: number): ChartTone {
  return tones[index % tones.length];
}

export function computeCostShares(costDistribution: CostCategoryPoint[]): { total: number; shares: CostShare[] } {
  const total = costDistribution.reduce((acc, item) => acc + item.amount, 0);
  const shares = costDistribution.map((item, index) => ({
    ...item,
    percent: toBarPercent(item.amount, total),
    tone: pickTone(COST_SHARE_TONES, index),
  }));
  return { total, shares };
}

/** Each bar is scaled against the crop with the largest harvest and split into optimal and spoilage. */
export function computeCropYieldBars(series: CropYieldPoint[]): CropYieldBar[] {
  const largestTotal = Math.max(1, ...series.map((entry) => entry.optimalKilos + entry.spoilageKilos));
  return series.map((entry) => {
    const total = entry.optimalKilos + entry.spoilageKilos;
    return {
      ...entry,
      optimalPercent: toBarPercent(entry.optimalKilos, total),
      relativeWidthPercent: Math.round(toBarPercent(total, largestTotal)),
    };
  });
}

export function buildGeneralDashboardView(data: GeneralDashboardAnalytics | null): GeneralDashboardView {
  const { total, shares } = computeCostShares(data?.costDistribution ?? []);
  return {
    cards: data?.cards ?? EMPTY_GENERAL_CARDS,
    totalOperatingCost: total,
    costShares: shares,
    cropYieldBars: computeCropYieldBars(data?.cropYieldSeries ?? []),
    topConsumedSupplies: data?.topConsumedSupplies ?? [],
  };
}
