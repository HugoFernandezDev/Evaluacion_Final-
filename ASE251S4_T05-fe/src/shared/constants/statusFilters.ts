/** Status filter values shared by every catalog listing (UI-only, not sent to the backend). */
export const STATUS_FILTERS = {
  ALL: 'ALL',
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export type StatusFilter = (typeof STATUS_FILTERS)[keyof typeof STATUS_FILTERS];

export const DEFAULT_STATUS_FILTER: StatusFilter = STATUS_FILTERS.ALL;

export const STATUS_FILTER_OPTIONS: readonly StatusFilter[] = [
  STATUS_FILTERS.ALL,
  STATUS_FILTERS.ACTIVE,
  STATUS_FILTERS.INACTIVE,
];

/** Returns true when ``isActive`` matches the selected status filter. */
export function matchesStatusFilter(filter: StatusFilter, isActive: boolean): boolean {
  if (filter === STATUS_FILTERS.ACTIVE) return isActive;
  if (filter === STATUS_FILTERS.INACTIVE) return !isActive;
  return true;
}
