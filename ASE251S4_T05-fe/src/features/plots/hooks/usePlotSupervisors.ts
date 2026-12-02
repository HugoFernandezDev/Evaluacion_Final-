import { useEffect, useState } from 'react';
import { userService } from '../../users/services/userService';

/** Active user names that can be assigned as plot manager. */
export function usePlotSupervisors() {
  const [names, setNames] = useState<string[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    userService
      .listByStatus(true, controller.signal)
      .then((users) => {
        if (controller.signal.aborted) return;
        const fullNames = users.map((user) => `${user.firstName} ${user.lastName}`.trim());
        setNames([...new Set(fullNames.filter(Boolean))].sort((a, b) => a.localeCompare(b)));
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
    return () => controller.abort();
  }, []);

  return { names, loadFailed };
}
