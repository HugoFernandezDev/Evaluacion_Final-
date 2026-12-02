import { useCatalogLoader } from '../../../shared/hooks/useCatalogLoader';
import { activityService } from '../../activities/services/activityService';
import type { CropActivity } from '../../activities/types/activity.types';
import { userService } from '../../users/services/userService';
import type { User } from '../../users/types/user.types';

interface AssignmentCatalogs {
  activities: CropActivity[];
  users: User[];
}

const EMPTY_CATALOGS: AssignmentCatalogs = { activities: [], users: [] };
const CATALOG_ERROR_MESSAGE = 'Error al cargar catálogos de actividades y usuarios.';

async function loadAssignmentCatalogs(signal: AbortSignal): Promise<AssignmentCatalogs> {
  const [activities, users] = await Promise.all([
    activityService.list(signal),
    userService.listByStatus(true, signal),
  ]);
  const activeActivities = activities
    .filter((activity) => activity.active)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.id - a.id;
    });
  return { activities: activeActivities, users };
}

/** Active activities and workers offered by the new assignment form. */
export function useAssignmentCatalogs() {
  const { catalog, ...loadState } = useCatalogLoader(loadAssignmentCatalogs, EMPTY_CATALOGS, CATALOG_ERROR_MESSAGE);
  return { ...catalog, ...loadState };
}
