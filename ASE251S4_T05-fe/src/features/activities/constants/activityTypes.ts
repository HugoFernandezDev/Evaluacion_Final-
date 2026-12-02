import { ALL_OPTIONS_FILTER } from '../../../shared/constants/listFilters';

/** Single catalog of field activity types offered when registering a labor and when filtering. */
export const ACTIVITY_TYPES = [
  'Riego Tecnificado',
  'Fertilización y Enmiendas',
  'Control Fitosanitario',
  'Poda y Mantenimiento',
  'Monitoreo y Deshierbe',
] as const;

export const ACTIVITY_TYPE_FILTERS = [ALL_OPTIONS_FILTER, ...ACTIVITY_TYPES] as const;
