import { useCallback, useEffect, useState } from 'react';
import { fieldRecordService } from '../services/fieldRecordService';
import type { FieldRecord } from '../types/fieldRecord.types';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useFieldRecords() {
  const [fieldRecords, setFieldRecords] = useState<FieldRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const loadFieldRecords = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fieldRecordService
      .list(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setFieldRecords(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : 'No se pudieron cargar las fichas de campo.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken]);

  return {
    fieldRecords,
    loading,
    loadError,
    loadFieldRecords,
  };
}
