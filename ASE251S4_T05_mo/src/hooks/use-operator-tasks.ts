import { useCallback, useMemo, useRef, useState } from 'react';
import { OperatorTaskService } from '../services';
import type { OperatorTaskDto, OperatorTaskFilter, OperatorTaskStatus } from '../types';
import { confirmAction, showAlert } from '../utils';
import { useFetch } from './use-fetch';

/**
 * Encapsulates operator task fetching, status filtering, live workflow transitions,
 * and backend completion with inventory deduction.
 */
export function useOperatorTasks(userId?: string) {
  const [filter, setFilter] = useState<OperatorTaskFilter>('pending');
  const [completingId, setCompletingId] = useState<number | null>(null);
  const isCompletingRef = useRef(false);
  const [taskStatuses, setTaskStatuses] = useState<Record<number, OperatorTaskStatus>>({});

  const { data, loading, error, reload } = useFetch(
    (signal) => OperatorTaskService.listAssignedTasks(userId, signal),
    [userId],
  );

  const getTaskStatus = useCallback(
    (task: OperatorTaskDto): OperatorTaskStatus => {
      if (task.completed) return 'completed';
      return taskStatuses[task.activityId] ?? 'pending';
    },
    [taskStatuses],
  );

  const filteredTasks = useMemo(() => {
    const tasks = data ?? [];
    return tasks.filter((task) => {
      const status = getTaskStatus(task);
      if (filter === 'pending') return status === 'pending';
      if (filter === 'in_progress') return status === 'in_progress';
      if (filter === 'completed') return status === 'completed';
      return true;
    });
  }, [data, filter, getTaskStatus]);

  const completeTask = useCallback(
    async (task: OperatorTaskDto) => {
      if (isCompletingRef.current) return;
      isCompletingRef.current = true;

      const { activityId } = task;
      const confirmed = await confirmAction(
        'Finalizar labor agrícola',
        `¿Confirma que culminó la labor "${task.activityType}" en el cultivo "${task.cropName ?? 'de campo'}"? Se descontarán automáticamente los insumos utilizados.`,
      );
      if (!confirmed) {
        isCompletingRef.current = false;
        return;
      }

      setCompletingId(activityId);
      try {
        await OperatorTaskService.completeTask(activityId);
        setTaskStatuses((prev) => ({ ...prev, [activityId]: 'completed' }));
        showAlert(
          'Labor completada con éxito',
          'La labor fue registrada como finalizada y el inventario de insumos fue actualizado automáticamente en el sistema.',
        );
        await reload();
      } catch (err) {
        showAlert(
          'Error al finalizar labor',
          err instanceof Error ? err.message : 'No se pudo completar la labor',
        );
      } finally {
        isCompletingRef.current = false;
        setCompletingId(null);
      }
    },
    [reload],
  );

  const changeTaskStatus = useCallback(
    async (task: OperatorTaskDto, nextStatus: OperatorTaskStatus) => {
      const currentStatus = getTaskStatus(task);
      if (currentStatus === nextStatus) return;

      if (nextStatus === 'completed') {
        await completeTask(task);
        return;
      }

      setTaskStatuses((prev) => ({ ...prev, [task.activityId]: nextStatus }));
      if (nextStatus === 'in_progress') {
        showAlert(
          'Labor En Proceso',
          `Ha iniciado la labor "${task.activityType}" en el lote/cultivo "${task.cropName ?? 'de campo'}". Recuerde finalizarla al terminar la jornada.`,
        );
      }
    },
    [getTaskStatus, completeTask],
  );

  return {
    data,
    filteredTasks,
    filter,
    setFilter,
    loading,
    error,
    reload,
    completingId,
    getTaskStatus,
    changeTaskStatus,
    completeTask,
  };
}
