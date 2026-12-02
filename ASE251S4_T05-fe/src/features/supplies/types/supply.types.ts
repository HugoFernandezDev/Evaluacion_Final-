export interface Supply {
  id: string;
  name: string;
  description?: string;
  unitPrice: number;
  stock: number;
  unitOfMeasure: string;
  supplyType: string;
  supplier?: string;
  presentation?: string;
  active: boolean;
}

export interface SupplyFormData {
  name: string;
  description: string;
  unitPrice: number;
  stock: number;
  unitOfMeasure: string;
  supplyType: string;
  supplier: string;
  presentation: string;
}
