import { useCallback, useEffect, useState } from 'react';
import type { FeedbackNotice } from '../../../shared/types/common.types';
import { cropService } from '../services/cropService';
import type { Crop } from '../types/crop.types';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useCrops() {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const loadCrops = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    // Harvested crops are inactive; both states feed the page's status filter.
    Promise.all([
      cropService.listByStatus(true, controller.signal),
      cropService.listByStatus(false, controller.signal),
    ])
      .then(([active, inactive]) => {
        if (!controller.signal.aborted) setCrops([...active, ...inactive]);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : 'No se pudieron cargar los ciclos de cultivo.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken]);

  const exportExcel = useCallback(async (items: Crop[]) => {
    try {
      await cropService.exportExcel(items);
    } catch (error: unknown) {
      setNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'No se pudo exportar los cultivos a Excel.',
      });
    }
  }, []);

  const exportPdf = useCallback(async (items: Crop[]) => {
    try {
      await cropService.exportPdf(items);
    } catch (error: unknown) {
      setNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'No se pudo exportar los cultivos a PDF.',
      });
    }
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  return {
    crops,
    loading,
    loadError,
    notice,
    loadCrops,
    exportExcel,
    exportPdf,
    dismissNotice,
  };
}
