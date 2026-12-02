export interface ActivitySupplyDetail {
  id: string;
  detailId?: number;
  supplyId: string;
  supplyName?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface CropActivity {
  id: number;
  cropId: number;
  cropName?: string;
  activityType: string;
  description?: string;
  activityDate?: string;
  scheduledDate?: string;
  completedDate?: string;
  totalCost: number;
  active: boolean;
  completed: boolean;
  phytosanitaryAlert: boolean;
  details: ActivitySupplyDetail[];
}

export interface ActivityDetailRequest {
  supplyId: string;
  quantity: number;
}

export interface ActivityRequestPayload {
  cropId: number;
  activityType: string;
  description?: string;
  details: ActivityDetailRequest[];
}

export interface ActivityHeaderState {
  cropId: number | '';
  activityType: string;
  description: string;
}

export interface ActivityLineState {
  supplyId: string;
  quantity: number | '';
}

export interface EnrichedActivityLine {
  supplyId: string;
  supplyName: string;
  supplyType: string;
  unitOfMeasure: string;
  unitPrice: number;
  availableStock: number;
  quantity: number | '';
  subtotal: number;
  error?: string;
}

export interface ActivityHeaderErrors {
  cropId?: string;
  activityType?: string;
  description?: string;
}
