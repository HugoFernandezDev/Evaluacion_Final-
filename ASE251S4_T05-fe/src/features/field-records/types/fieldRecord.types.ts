export interface FieldRecord {
  id: string;
  recordCode: string;
  cropId?: number;
  cropName?: string;
  userId?: string;
  technicalSupervisor: string;
  recordDate: string;
  phenologicalStage: string;
  ambientTemperature?: number;
  relativeHumidity?: number;
  weatherCondition?: string;
  cropStatus?: string;
  needsIrrigation: boolean;
  needsFumigation: boolean;
  diagnosis?: string;
  actionTaken?: string;
  pendingAction?: string;
  notes?: string;
  active: boolean;
}
