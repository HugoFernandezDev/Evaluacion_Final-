import { useCallback, useEffect, useState } from 'react';
import { analyticsService } from '../services/analyticsService';
import type {
  FieldOperationsAnalytics,
  FieldOperationsFilters,
  GeneralDashboardAnalytics,
  HarvestFilters,
  HarvestOperationsAnalytics,
  WorkforceAnalytics,
  WorkforceFilters,
} from '../types/analytics.types';

export type DashboardSection = 'general' | 'fieldOperations' | 'harvests' | 'workforce';

export type DashboardSectionErrors = Partial<Record<DashboardSection, string>>;

export const DEFAULT_FIELD_FILTERS: FieldOperationsFilters = {
  startDate: '',
  endDate: '',
  activityType: '',
  completed: '',
  supplyType: '',
  stockLimit: '20',
  top: '10',
};

export const DEFAULT_HARVEST_FILTERS: HarvestFilters = {
  startDate: '',
  endDate: '',
  crop: '',
  supervisor: '',
  top: '10',
};

export const DEFAULT_WORKFORCE_FILTERS: WorkforceFilters = {
  startDate: '',
  endDate: '',
  activityType: '',
  role: '',
  activeStatus: '',
  groupBy: 'mes',
  plotsInUse: '',
  top: '10',
};

const UNKNOWN_SECTION_ERROR = 'Error desconocido al consultar el servicio.';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : UNKNOWN_SECTION_ERROR;
}

/** Loads the four analytics sections independently with live dynamic Backend 2 query filters. */
export function useDashboard() {
  const [sectionLoading, setSectionLoading] = useState<Record<DashboardSection, boolean>>({
    general: true,
    fieldOperations: true,
    harvests: true,
    workforce: true,
  });
  const [sectionErrors, setSectionErrors] = useState<DashboardSectionErrors>({});
  const [generalData, setGeneralData] = useState<GeneralDashboardAnalytics | null>(null);
  const [fieldOperationsData, setFieldOperationsData] = useState<FieldOperationsAnalytics | null>(null);
  const [harvestOperationsData, setHarvestOperationsData] = useState<HarvestOperationsAnalytics | null>(null);
  const [workforceData, setWorkforceData] = useState<WorkforceAnalytics | null>(null);

  const [fieldFilters, setFieldFiltersState] = useState<FieldOperationsFilters>(DEFAULT_FIELD_FILTERS);
  const [harvestFilters, setHarvestFiltersState] = useState<HarvestFilters>(DEFAULT_HARVEST_FILTERS);
  const [workforceFilters, setWorkforceFiltersState] = useState<WorkforceFilters>(DEFAULT_WORKFORCE_FILTERS);
  const [reloadToken, setReloadToken] = useState(0);

  const setFieldFilters = useCallback((next: FieldOperationsFilters) => {
    setSectionLoading((prev) => ({ ...prev, fieldOperations: true }));
    setFieldFiltersState(next);
  }, []);

  const setHarvestFilters = useCallback((next: HarvestFilters) => {
    setSectionLoading((prev) => ({ ...prev, harvests: true }));
    setHarvestFiltersState(next);
  }, []);

  const setWorkforceFilters = useCallback((next: WorkforceFilters) => {
    setSectionLoading((prev) => ({ ...prev, workforce: true }));
    setWorkforceFiltersState(next);
  }, []);

  const loadDashboard = useCallback(() => {
    setSectionLoading({ general: true, fieldOperations: true, harvests: true, workforce: true });
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    analyticsService
      .getGeneralDashboard(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setGeneralData(data);
        setSectionErrors((prev) => ({ ...prev, general: undefined }));
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setSectionErrors((prev) => ({ ...prev, general: describeError(error) }));
      })
      .finally(() => {
        if (!controller.signal.aborted) setSectionLoading((prev) => ({ ...prev, general: false }));
      });
    return () => controller.abort();
  }, [reloadToken]);

  useEffect(() => {
    const controller = new AbortController();
    analyticsService
      .getFieldOperations(controller.signal, fieldFilters)
      .then((data) => {
        if (controller.signal.aborted) return;
        setFieldOperationsData(data);
        setSectionErrors((prev) => ({ ...prev, fieldOperations: undefined }));
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setSectionErrors((prev) => ({ ...prev, fieldOperations: describeError(error) }));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setSectionLoading((prev) => ({ ...prev, fieldOperations: false }));
        }
      });
    return () => controller.abort();
  }, [fieldFilters, reloadToken]);

  useEffect(() => {
    const controller = new AbortController();
    analyticsService
      .getHarvestOperations(controller.signal, harvestFilters)
      .then((data) => {
        if (controller.signal.aborted) return;
        setHarvestOperationsData(data);
        setSectionErrors((prev) => ({ ...prev, harvests: undefined }));
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setSectionErrors((prev) => ({ ...prev, harvests: describeError(error) }));
      })
      .finally(() => {
        if (!controller.signal.aborted) setSectionLoading((prev) => ({ ...prev, harvests: false }));
      });
    return () => controller.abort();
  }, [harvestFilters, reloadToken]);

  useEffect(() => {
    const controller = new AbortController();
    analyticsService
      .getWorkforceAnalytics(controller.signal, workforceFilters)
      .then((data) => {
        if (controller.signal.aborted) return;
        setWorkforceData(data);
        setSectionErrors((prev) => ({ ...prev, workforce: undefined }));
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setSectionErrors((prev) => ({ ...prev, workforce: describeError(error) }));
      })
      .finally(() => {
        if (!controller.signal.aborted) setSectionLoading((prev) => ({ ...prev, workforce: false }));
      });
    return () => controller.abort();
  }, [workforceFilters, reloadToken]);

  const loading = Object.values(sectionLoading).some(Boolean);

  return {
    loading,
    sectionLoading,
    sectionErrors,
    generalData,
    fieldOperationsData,
    harvestOperationsData,
    workforceData,
    fieldFilters,
    setFieldFilters,
    resetFieldFilters: () => setFieldFilters(DEFAULT_FIELD_FILTERS),
    harvestFilters,
    setHarvestFilters,
    resetHarvestFilters: () => setHarvestFilters(DEFAULT_HARVEST_FILTERS),
    workforceFilters,
    setWorkforceFilters,
    resetWorkforceFilters: () => setWorkforceFilters(DEFAULT_WORKFORCE_FILTERS),
    loadDashboard,
  };
}
