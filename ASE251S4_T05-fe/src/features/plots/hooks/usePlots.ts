import { useCallback, useEffect, useState } from 'react';
import type { FeedbackNotice } from '../../../shared/types/common.types';
import { plotService } from '../services/plotService';
import type { Plot, PlotFormData } from '../types/plot.types';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function usePlots() {
  const [plots, setPlots] = useState<Plot[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const loadPlots = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    plotService
      .list(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPlots(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : 'No se pudieron cargar las parcelas de cultivo.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken]);

  const savePlot = useCallback(
    async (data: PlotFormData, editingId?: string) => {
      if (editingId) {
        await plotService.update(editingId, data);
        setNotice({ tone: 'success', message: `Parcela "${data.name}" actualizada correctamente.` });
      } else {
        await plotService.create(data);
        setNotice({ tone: 'success', message: `Parcela "${data.name}" creada correctamente.` });
      }
      loadPlots();
    },
    [loadPlots],
  );

  const togglePlotStatus = useCallback(
    async (plot: Plot, action: 'delete' | 'restore') => {
      try {
        if (action === 'delete') {
          await plotService.deactivate(plot.id);
          setNotice({ tone: 'success', message: `Parcela "${plot.name}" desactivada correctamente.` });
        } else {
          await plotService.restore(plot.id);
          setNotice({ tone: 'success', message: `Parcela "${plot.name}" reactivada correctamente.` });
        }
      } catch (error: unknown) {
        // The page banner reports the failure too, so it stays visible after the dialog closes.
        const verb = action === 'delete' ? 'desactivar' : 'restaurar';
        setNotice({
          tone: 'error',
          message: `No se pudo ${verb} la parcela "${plot.name}": ${error instanceof Error ? error.message : 'error desconocido'}`,
        });
        throw error;
      }
      loadPlots();
    },
    [loadPlots],
  );

  const exportExcel = useCallback(async (items: Plot[]) => {
    try {
      await plotService.exportExcel(items);
    } catch (error: unknown) {
      setNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'No se pudo exportar las parcelas a Excel.',
      });
    }
  }, []);

  const exportPdf = useCallback(async (items: Plot[]) => {
    try {
      await plotService.exportPdf(items);
    } catch (error: unknown) {
      setNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'No se pudo exportar las parcelas a PDF.',
      });
    }
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  return {
    plots,
    loading,
    loadError,
    notice,
    loadPlots,
    savePlot,
    togglePlotStatus,
    exportExcel,
    exportPdf,
    dismissNotice,
  };
}
