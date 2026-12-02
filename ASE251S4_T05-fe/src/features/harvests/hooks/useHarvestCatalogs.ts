import { useCatalogLoader } from '../../../shared/hooks/useCatalogLoader';
import { cropService } from '../../crops/services/cropService';
import type { Crop } from '../../crops/types/crop.types';

const EMPTY_CROPS: Crop[] = [];
const CATALOG_ERROR_MESSAGE = 'Error al cargar catálogo de cultivos.';

const loadActiveCrops = (signal: AbortSignal) => cropService.listByStatus(true, signal);

/** Active crops offered by the new harvest form. */
export function useHarvestCatalogs() {
  const { catalog, ...loadState } = useCatalogLoader(loadActiveCrops, EMPTY_CROPS, CATALOG_ERROR_MESSAGE);
  return { crops: catalog, ...loadState };
}
