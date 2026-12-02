import { ALL_OPTIONS_FILTER } from '../../../shared/constants/listFilters';

/** Phenological stages recorded in field records, used by the stage filter. */
export const FIELD_RECORD_STAGES = [
  'Brotación',
  'Floración',
  'Cuajado',
  'Desarrollo de Fruto',
  'Maduración',
] as const;

export const FIELD_RECORD_STAGE_FILTERS = [ALL_OPTIONS_FILTER, ...FIELD_RECORD_STAGES] as const;
