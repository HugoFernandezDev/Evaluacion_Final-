export interface AssignmentWorkerDetail {
  id: string;
  detailId?: number;
  userId: string;
  workerName?: string;
  crewRole?: string;
  hourlyCost?: number;
  laborCost: number;
  subtotal: number;
}

export interface WorkerAssignment {
  id: number;
  activityId?: number;
  activityType?: string;
  assignmentDate: string;
  hoursWorked: number;
  totalLaborCost: number;
  supervisor?: string;
  notes?: string;
  active: boolean;
  details: AssignmentWorkerDetail[];
}

export interface AssignmentDetailRequest {
  userId: string;
  laborCost: number;
}

export interface WorkerAssignmentRequestPayload {
  activityId: number;
  hoursWorked: number;
  notes?: string;
  details: AssignmentDetailRequest[];
}

export interface AssignmentHeaderState {
  activityId: number | '';
  hoursWorked: number | '';
  notes: string;
}

export interface AssignmentLineState {
  userId: string;
  laborCost: number | '';
}

export interface EnrichedAssignmentLine {
  userId: string;
  fullName: string;
  role: string;
  phone: string;
  laborCost: number | '';
  subtotal: number;
  error?: string;
}

export interface AssignmentHeaderErrors {
  activityId?: string;
  hoursWorked?: string;
  notes?: string;
}
