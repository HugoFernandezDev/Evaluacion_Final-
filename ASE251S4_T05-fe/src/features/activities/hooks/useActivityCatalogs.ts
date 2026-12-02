import { useCatalogLoader } from '../../../shared/hooks/useCatalogLoader';
import { cropService } from '../../crops/services/cropService';
import type { Crop } from '../../crops/types/crop.types';
import { supplyService } from '../../supplies/services/supplyService';
import type { Supply } from '../../supplies/types/supply.types';

interface ActivityCatalogs {
  crops: Crop[];
  supplies: Supply[];
}

const EMPTY_CATALOGS: ActivityCatalogs = { crops: [], supplies: [] };
const CATALOG_ERROR_MESSAGE = 'Error al cargar catálogos de cultivos e insumos.';

async function loadActivityCatalogs(signal: AbortSignal): Promise<ActivityCatalogs> {
  const [crops, supplies] = await Promise.all([
    cropService.listByStatus(true, signal),
    supplyService.listByStatus(true, signal),
  ]);
  return { crops, supplies };
}

/** Active crops and supplies offered by the new activity form. */
export function useActivityCatalogs() {
  const { catalog, ...loadState } = useCatalogLoader(loadActivityCatalogs, EMPTY_CATALOGS, CATALOG_ERROR_MESSAGE);
  return { ...catalog, ...loadState };
}
