export interface HarvestDetail {
  id: string;
  detailId?: number;
  cropId?: number;
  optimalKilos: number;
  spoilageKilos: number;
  totalKilos: number;
  spoilagePercentage: number;
}

export interface Harvest {
  id: number;
  harvestDate: string;
  supervisor: string;
  notes?: string;
  active: boolean;
  details: HarvestDetail[];
}

export interface HarvestDetailRequest {
  cropId: number;
  optimalKilos: number;
  spoilageKilos: number;
}

export interface HarvestRequestPayload {
  supervisor: string;
  harvestDate: string;
  details: HarvestDetailRequest[];
}

export interface HarvestHeaderState {
  harvestDate: string;
  supervisor: string;
}

export interface HarvestLineState {
  cropId: number;
  optimalKilos: number | '';
  spoilageKilos: number | '';
}

export interface EnrichedHarvestLine {
  cropId: number;
  cropName: string;
  variety: string;
  plotLabel: string;
  optimalKilos: number | '';
  spoilageKilos: number | '';
  numericOptimalKilos: number;
  numericSpoilageKilos: number;
  totalKilos: number;
  spoilagePercentage: number;
  error?: string;
}

export interface HarvestHeaderErrors {
  harvestDate?: string;
  supervisor?: string;
}
