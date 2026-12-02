export interface AuditMetadata {
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
  restoredAt?: string;
}

export interface SupplyDto extends AuditMetadata {
  kind: 'supplies';
  id: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  supplyType: string;
  unitOfMeasure: string;
  supplier?: string;
  presentation?: string;
}

export interface SoilConditionsDto {
  texture?: string;
  averagePh?: number;
  organicMatterPct?: number;
}

export interface IrrigationSystemDto {
  systemType?: string;
  flowRateLph?: number;
  valveSector?: string;
}

export interface PlotDto extends AuditMetadata {
  kind: 'plots';
  id: string;
  name: string;
  location?: string;
  areaHectares: number;
  soilType: string;
  irrigationStatus: string;
  manager?: string;
  currentCrop?: string;
  lastPlantingDate?: string;
  estimatedYield?: string;
  notes?: string;
  soilConditions?: SoilConditionsDto;
  irrigationSystem?: IrrigationSystemDto;
  inUse: boolean;
}

export interface UserDto extends AuditMetadata {
  kind: 'users';
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  birthDate?: string;
  hireDate?: string;
}

export interface CropDto extends AuditMetadata {
  kind: 'crops';
  id: string;
  plotId: string;
  plotName?: string;
  plotAreaHectares?: number;
  plotSoilType?: string;
  plotInUse?: boolean;
  name: string;
  cropType: string;
  irrigationFrequencyDays: number;
  idealTemperature: number;
  plantingDate?: string;
  requiresShade: boolean;
  notes?: string;
}

export type MasterEntityDto = SupplyDto | PlotDto | CropDto | UserDto;

export interface SupplyWriteDto {
  name: string;
  description?: string;
  price: number;
  stock: number;
  supplyType: string;
  unitOfMeasure: string;
  supplier?: string;
  presentation?: string;
}

export interface PlotWriteDto {
  name: string;
  location?: string;
  areaHectares: number;
  soilType: string;
  irrigationStatus: string;
  manager?: string;
  currentCrop?: string;
  lastPlantingDate?: string;
  estimatedYield?: string;
  notes?: string;
  soilConditions?: SoilConditionsDto;
  irrigationSystem?: IrrigationSystemDto;
  inUse: boolean;
}

export interface UserWriteDto {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  role: string;
  birthDate?: string;
  hireDate?: string;
}

export interface CropWriteDto {
  plotId: string;
  name: string;
  cropType: string;
  irrigationFrequencyDays: number;
  idealTemperature: number;
  plantingDate?: string;
  requiresShade: boolean;
  notes?: string;
}

export type MasterWriteDto = SupplyWriteDto | PlotWriteDto | CropWriteDto | UserWriteDto;

export interface HarvestDetailDto {
  id: string;
  cropId: number;
  optimalKilos: number;
  lossKilos: number;
  totalKilos: number;
}

export interface HarvestDto extends AuditMetadata {
  kind: 'harvests';
  id: string;
  manager: string;
  harvestDate: string;
  details: HarvestDetailDto[];
}

export interface ActivityDetailDto {
  id: string;
  supplyId: string;
  supplyName?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface ActivityDto extends AuditMetadata {
  kind: 'activities';
  id: string;
  cropId: number;
  cropName?: string;
  activityType: string;
  description?: string;
  activityDate?: string;
  completed: boolean;
  totalCost: number;
  details: ActivityDetailDto[];
}

export interface AssignmentDetailDto {
  id: string;
  userId: string;
  workerFullName?: string;
  laborCost: number;
}

export interface AssignmentDto extends AuditMetadata {
  kind: 'assignments';
  id: string;
  activityId: number;
  activityType?: string;
  cropName?: string;
  assignmentDate?: string;
  hoursWorked: number;
  totalLaborCost: number;
  notes?: string;
  details: AssignmentDetailDto[];
}

export type TransactionEntityDto = HarvestDto | ActivityDto | AssignmentDto;

export interface HarvestWriteDto {
  manager: string;
  harvestDate: string;
  details: { cropId: number; optimalKilos: number; lossKilos: number }[];
}

export interface ActivityWriteDto {
  cropId: number;
  activityType: string;
  description?: string;
  details: { supplyId: string; quantity: number }[];
}

export interface AssignmentWriteDto {
  activityId: number;
  hoursWorked: number;
  notes?: string;
  details: { userId: string; laborCost: number }[];
}

export type TransactionWriteDto = HarvestWriteDto | ActivityWriteDto | AssignmentWriteDto;

export interface FieldRecordDto extends AuditMetadata {
  id: string;
  recordCode?: string;
  cropId?: number;
  cropName?: string;
  userId?: string;
  evaluatorName?: string;
  recordDate?: string;
  phenologicalStage?: string;
  cropStatus?: string;
  weatherCondition?: string;
  ambientTemperature?: number;
  relativeHumidity?: number;
  needsIrrigation: boolean;
  needsFumigation: boolean;
  diagnosis?: string;
  actionTaken?: string;
  pendingAction?: string;
}

export interface FieldRecordWriteDto {
  recordCode?: string;
  cropId: number;
  userId: string;
  recordDate: string;
  phenologicalStage: string;
  cropStatus: string;
  weatherCondition: string;
  ambientTemperature?: number;
  relativeHumidity?: number;
  needsIrrigation: boolean;
  needsFumigation: boolean;
  diagnosis?: string;
  actionTaken?: string;
  pendingAction?: string;
}

export interface OperatorTaskSupplyDto {
  id: string;
  supplyId?: string;
  supplyName?: string;
  quantity?: number;
  unitOfMeasure?: string;
}

export interface OperatorTaskDto {
  activityId: number;
  cropId?: number;
  cropName?: string;
  activityType: string;
  description?: string;
  activityDate?: string;
  completed: boolean;
  totalCost?: number;
  details: OperatorTaskSupplyDto[];
}

export type OperatorTaskStatus = 'pending' | 'in_progress' | 'completed';
export type OperatorTaskFilter = 'pending' | 'in_progress' | 'completed' | 'all';

export interface CropCatalogDto {
  cropId: number;
  name: string;
  cropType?: string;
}

export interface PlotCatalogDto {
  id: string;
  name: string;
  areaHectares: number;
  soilType?: string;
  currentCrop?: string;
  inUse: boolean;
}

export interface SupplyCatalogDto {
  id: string;
  name: string;
  price: number;
  stock: number;
  unitOfMeasure: string;
}

export interface UserCatalogDto {
  id: string;
  firstName: string;
  lastName: string;
  role?: string;
}

export interface ActivityCatalogDto {
  activityId: number;
  activityType: string;
  cropName?: string;
}
