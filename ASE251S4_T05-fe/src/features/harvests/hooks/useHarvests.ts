import { useCallback, useEffect, useState } from 'react';
import { useDataVersion } from '../../../shared/utils/dataInvalidation';
import { harvestService } from '../services/harvestService';
import type { Harvest } from '../types/harvest.types';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useHarvests() {
  const [harvests, setHarvests] = useState<Harvest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const dataVersion = useDataVersion('harvests');

  const loadHarvests = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    harvestService
      .list(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setHarvests(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : 'No se pudieron cargar los registros de cosecha.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken, dataVersion]);

  return {
    harvests,
    loading,
    loadError,
    loadHarvests,
  };
}
