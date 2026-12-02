import { useCallback, useEffect, useState } from 'react';
import { useDataVersion } from '../../../shared/utils/dataInvalidation';
import { activityService } from '../services/activityService';
import type { CropActivity } from '../types/activity.types';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useActivities() {
  const [activities, setActivities] = useState<CropActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const dataVersion = useDataVersion('activities');

  const loadActivities = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    activityService
      .list(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setActivities(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : 'No se pudieron cargar las labores de campo.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken, dataVersion]);

  return {
    activities,
    loading,
    loadError,
    loadActivities,
  };
}
