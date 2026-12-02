export interface GeneralAnalyticsCards {
  harvestedKilos: number;
  harvestEfficiencyPercent: number;
  inventoryValue: number;
  criticalStockSupplies: number;
  activityCompletionRatePercent: number;
  totalLaborCost: number;
  activeUsers: number;
}

export interface CostCategoryPoint {
  category: string;
  amount: number;
}

export interface CropYieldPoint {
  crop: string;
  optimalKilos: number;
  spoilageKilos: number;
  spoilageRatePercent: number;
}

export interface TopConsumedSupplyRow {
  supplyId: string;
  name: string;
  consumedQuantity: number;
  totalSpent: number;
  currentStock: number;
}

export interface GeneralDashboardAnalytics {
  cards: GeneralAnalyticsCards;
  costDistribution: CostCategoryPoint[];
  cropYieldSeries: CropYieldPoint[];
  topConsumedSupplies: TopConsumedSupplyRow[];
}

export interface FieldActivitiesSummary {
  totalActivities: number;
  completed: number;
  pending: number;
  completionRatePercent: number;
  accumulatedTotalCost: number;
}

export interface ActivityByTypePoint {
  activityType: string;
  totalCost: number;
  count: number;
}

export interface SuppliesSummary {
  totalSupplies: number;
  totalStockUnits: number;
  totalInventoryValue: number;
  criticalStockSupplies: number;
}

export interface SupplyByTypePoint {
  supplyType: string;
  items: number;
  stock: number;
  value: number;
  valuePercentage: number;
}

export interface CriticalStockItem {
  supplyId: string;
  name: string;
  stock: number;
  unitOfMeasure: string;
  supplyType: string;
  supplier: string;
}

export interface FieldOperationsAnalytics {
  activities: FieldActivitiesSummary;
  activitiesByType: ActivityByTypePoint[];
  supplies: SuppliesSummary;
  suppliesByType: SupplyByTypePoint[];
  criticalStock: CriticalStockItem[];
  topConsumption: TopConsumedSupplyRow[];
}

export interface HarvestQualityPoint {
  category: string;
  kilos: number;
  percentage: number;
}

export interface HarvestSummaryAnalytics {
  totalHarvests: number;
  optimalKilos: number;
  spoilageKilos: number;
  totalKilos: number;
  spoilageRatePercent: number;
  harvestEfficiencyPercent: number;
}

export interface HarvestMonthlyPoint {
  period: string;
  optimalKilos: number;
  spoilageKilos: number;
  totalKilos: number;
  spoilageRatePercent: number;
  totalHarvests: number;
}

export interface PlotYieldPoint {
  plotId: string;
  plotName: string;
  soilType: string;
  areaHectares: number;
  optimalKilos: number;
  spoilageKilos: number;
  totalKilos: number;
  yieldKgPerHa: number;
}

export interface HarvestSupervisorPoint {
  supervisor: string;
  optimalKilos: number;
  spoilageKilos: number;
  totalKilos: number;
  spoilageRatePercent: number;
  totalHarvests: number;
}

export interface HarvestOperationsAnalytics {
  summary: HarvestSummaryAnalytics;
  qualityBreakdown: HarvestQualityPoint[];
  byCrop: CropYieldPoint[];
  monthlySeries: HarvestMonthlyPoint[];
  yieldByPlot: PlotYieldPoint[];
  bySupervisor: HarvestSupervisorPoint[];
}

export interface WorkforceMonthlyPoint {
  label: string;
  hoursWorked: number;
  laborCost: number;
  assignments: number;
  averageHourlyRate: number;
}

export interface PlotBySoilPoint {
  soilType: string;
  totalPlots: number;
  inUsePlots: number;
  hectares: number;
  hectaresPercentage: number;
  estimatedYieldKg: number;
}

export interface WorkforceSummaryAnalytics {
  totalUsers: number;
  activeUsers: number;
  totalAssignments: number;
  totalHoursWorked: number;
  totalLaborCost: number;
  averageHourlyRate: number;
}

export interface RoleDistributionPoint {
  role: string;
  count: number;
  percentage: number;
}

export interface LaborByActivityPoint {
  activityType: string;
  hoursWorked: number;
  laborCost: number;
}

export interface WorkerRankingRow {
  userId: string;
  fullName: string;
  role: string;
  assignments: number;
  accumulatedCost: number;
}

export interface WorkforceAnalytics {
  summary: WorkforceSummaryAnalytics;
  byRole: RoleDistributionPoint[];
  laborByActivity: LaborByActivityPoint[];
  workerRanking: WorkerRankingRow[];
  monthlyEvolution: WorkforceMonthlyPoint[];
  plotsBySoil: PlotBySoilPoint[];
}

export interface FieldOperationsFilters {
  startDate: string;
  endDate: string;
  activityType: string;
  completed: '' | 'true' | 'false';
  supplyType: string;
  stockLimit: string;
  top: string;
}

export interface HarvestFilters {
  startDate: string;
  endDate: string;
  crop: string;
  supervisor: string;
  top: string;
}

export interface WorkforceFilters {
  startDate: string;
  endDate: string;
  activityType: string;
  role: string;
  activeStatus: '' | 'true' | 'false';
  groupBy: 'mes' | 'actividad';
  plotsInUse: '' | 'true' | 'false';
  top: string;
}
