export interface Plot {
  id: string;
  name: string;
  location?: string;
  areaHectares: number;
  soilType: string;
  supervisor?: string;
  irrigationStatus: string;
  currentCrop?: string;
  estimatedProduction?: string;
  lastPlantingDate?: string;
  notes?: string;
  active: boolean;
}

export interface PlotFormData {
  name: string;
  location: string;
  areaHectares: number;
  soilType: string;
  supervisor: string;
  irrigationStatus: string;
  currentCrop: string;
  estimatedProduction: string;
  notes: string;
}
