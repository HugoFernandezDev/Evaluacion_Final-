import { useCallback, useEffect, useState } from 'react';
import { useDataVersion } from '../../../shared/utils/dataInvalidation';
import { assignmentService } from '../services/assignmentService';
import type { WorkerAssignment } from '../types/assignment.types';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useAssignments() {
  const [assignments, setAssignments] = useState<WorkerAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const dataVersion = useDataVersion('assignments');

  const loadAssignments = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    assignmentService
      .list(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setAssignments(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : 'No se pudieron cargar las asignaciones de personal.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken, dataVersion]);

  return {
    assignments,
    loading,
    loadError,
    loadAssignments,
  };
}
