export interface Crop {
  id: number;
  name: string;
  cropType: string;
  variety: string;
  plotId: string;
  plotName?: string;
  plantingDate?: string;
  irrigationFrequencyDays?: number;
  idealTemperature?: number;
  requiresShade?: boolean;
  notes?: string;
  active: boolean;
}

export interface CropFormData {
  name: string;
  cropType: string;
  variety: string;
  plotId: string;
  plantingDate: string;
  irrigationFrequencyDays: number;
  idealTemperature: number;
  requiresShade: boolean;
  notes: string;
}
