import { useCallback, useEffect, useState } from 'react';
import type { FeedbackNotice } from '../../../shared/types/common.types';
import { userService } from '../services/userService';
import type { User, UserFormData } from '../types/user.types';

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const loadUsers = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    userService
      .list(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setUsers(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : 'No se pudo cargar la nómina de personal.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken]);

  const saveUser = useCallback(
    async (data: UserFormData, editingId?: string) => {
      if (editingId) {
        await userService.update(editingId, data);
        setNotice({
          tone: 'success',
          message: `Usuario "${data.firstName} ${data.lastName}" actualizado correctamente.`,
        });
      } else {
        await userService.create(data);
        setNotice({
          tone: 'success',
          message: `Usuario "${data.firstName} ${data.lastName}" registrado correctamente.`,
        });
      }
      loadUsers();
    },
    [loadUsers],
  );

  const toggleUserStatus = useCallback(
    async (user: User, action: 'delete' | 'restore') => {
      const fullName = `${user.firstName} ${user.lastName}`.trim();
      try {
        if (action === 'delete') {
          await userService.deactivate(user.id);
          setNotice({ tone: 'success', message: `Cuenta de "${fullName}" desactivada correctamente.` });
        } else {
          await userService.restore(user.id);
          setNotice({ tone: 'success', message: `Cuenta de "${fullName}" restaurada correctamente.` });
        }
      } catch (error: unknown) {
        // The page banner reports the failure too, so it stays visible after the dialog closes.
        const verb = action === 'delete' ? 'desactivar' : 'restaurar';
        setNotice({
          tone: 'error',
          message: `No se pudo ${verb} la cuenta de "${fullName}": ${error instanceof Error ? error.message : 'error desconocido'}`,
        });
        throw error;
      }
      loadUsers();
    },
    [loadUsers],
  );

  const exportExcel = useCallback(async (items: User[]) => {
    try {
      await userService.exportExcel(items);
    } catch (error: unknown) {
      setNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'No se pudo exportar la nómina a Excel.',
      });
    }
  }, []);

  const exportPdf = useCallback(async (items: User[]) => {
    try {
      await userService.exportPdf(items);
    } catch (error: unknown) {
      setNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'No se pudo exportar la nómina a PDF.',
      });
    }
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  return {
    users,
    loading,
    loadError,
    notice,
    loadUsers,
    saveUser,
    toggleUserStatus,
    exportExcel,
    exportPdf,
    dismissNotice,
  };
}
