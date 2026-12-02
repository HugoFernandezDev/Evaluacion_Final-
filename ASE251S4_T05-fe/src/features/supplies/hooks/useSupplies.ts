import { useCallback, useEffect, useState } from 'react';
import type { FeedbackNotice } from '../../../shared/types/common.types';
import { supplyService } from '../services/supplyService';
import type { Supply, SupplyFormData } from '../types/supply.types';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useSupplies() {
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const loadSupplies = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    supplyService
      .list(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSupplies(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : 'No se pudieron cargar los insumos agrícolas.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken]);

  const saveSupply = useCallback(
    async (data: SupplyFormData, editingId?: string) => {
      if (editingId) {
        await supplyService.update(editingId, data);
        setNotice({ tone: 'success', message: `Insumo "${data.name}" actualizado correctamente.` });
      } else {
        await supplyService.create(data);
        setNotice({ tone: 'success', message: `Insumo "${data.name}" registrado correctamente.` });
      }
      loadSupplies();
    },
    [loadSupplies],
  );

  const toggleSupplyStatus = useCallback(
    async (supply: Supply, action: 'delete' | 'restore') => {
      try {
        if (action === 'delete') {
          await supplyService.deactivate(supply.id);
          setNotice({ tone: 'success', message: `Insumo "${supply.name}" desactivado correctamente.` });
        } else {
          await supplyService.restore(supply.id);
          setNotice({ tone: 'success', message: `Insumo "${supply.name}" reactivado correctamente.` });
        }
      } catch (error: unknown) {
        // The page banner reports the failure too, so it stays visible after the dialog closes.
        const verb = action === 'delete' ? 'desactivar' : 'restaurar';
        setNotice({
          tone: 'error',
          message: `No se pudo ${verb} el insumo "${supply.name}": ${error instanceof Error ? error.message : 'error desconocido'}`,
        });
        throw error;
      }
      loadSupplies();
    },
    [loadSupplies],
  );

  const exportExcel = useCallback(async (items: Supply[]) => {
    try {
      await supplyService.exportExcel(items);
    } catch (error: unknown) {
      setNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'No se pudo exportar el reporte en Excel.',
      });
    }
  }, []);

  const exportPdf = useCallback(async (items: Supply[]) => {
    try {
      await supplyService.exportPdf(items);
    } catch (error: unknown) {
      setNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'No se pudo exportar el reporte en PDF.',
      });
    }
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  return {
    supplies,
    loading,
    loadError,
    notice,
    loadSupplies,
    saveSupply,
    toggleSupplyStatus,
    exportExcel,
    exportPdf,
    dismissNotice,
  };
}
